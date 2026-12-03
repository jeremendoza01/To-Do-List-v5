-- =====================================================================
-- Task Tracker: Seguridad completa (Supabase Auth + RLS, 0 CRITICAL)
--
-- ANTES de ejecutar este script en Supabase Dashboard → SQL Editor:
--   Ir a Authentication → Providers → Email → desactivar "Confirm email"
--
-- Qué hace este script (es seguro re-ejecutarlo):
--   1. Migra los usuarios existentes de public.users (incluido jeremendoza01)
--      a auth.users + auth.identities conservando exactamente sus UUIDs
--      para que mantengan todos sus proyectos, épicas, historias y tareas.
--   2. Elimina la columna "password" de public.users (resuelve Sensitive Columns Exposed).
--   3. Permite correo opcional (NULL) en public.users.email.
--   4. Crea el trigger para poblar public.users automáticamente al registrarse.
--   5. Limpia TODAS las políticas RLS viejas/duplicadas y crea políticas limpias
--      usando (select auth.uid()) en users, projects, epics, stories y tasks.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- 0) Limpieza de trigger y tabla temporal si existieran de pruebas anteriores
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.profiles cascade;

-- 1) Permitir email opcional en public.users ------------------------------
alter table public.users alter column email drop not null;

-- 2) Migrar usuarios existentes de public.users → auth.users --------------
--    (solo corre si todavía existe la columna password en public.users)
do $$
declare
  has_password_col boolean;
  u record;
  v_username text;
  v_auth_email text;
  v_contact_email text;
begin
  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'users'
      and column_name = 'password'
  ) into has_password_col;

  if not has_password_col then
    return;
  end if;

  for u in
    execute 'select id, username, email, password, first_name, last_name from public.users where username is not null and password is not null'
  loop
    v_username := lower(trim(u.username));
    v_auth_email := v_username || '@tasktracker.app';
    v_contact_email := nullif(trim(coalesce(u.email, '')), '');

    -- Normalizar username en public.users
    update public.users
       set username = v_username,
           email = v_contact_email
     where id = u.id;

    -- Insertar en auth.users solo si aún no existe ese id ni ese email interno
    if not exists (select 1 from auth.users where id = u.id or email = v_auth_email) then
      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        u.id,
        'authenticated',
        'authenticated',
        v_auth_email,
        extensions.crypt(u.password, extensions.gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object(
          'username', v_username,
          'first_name', coalesce(u.first_name, ''),
          'last_name', coalesce(u.last_name, ''),
          'contact_email', coalesce(v_contact_email, '')
        ),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        gen_random_uuid(),
        u.id,
        u.id::text,
        jsonb_build_object(
          'sub', u.id::text,
          'email', v_auth_email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );
    end if;
  end loop;
end $$;

-- 3) Quitar la columna password de public.users ---------------------------
--    (las contraseñas ahora viven hasheadas en auth.users)
alter table public.users drop column if exists password;

-- 4) Trigger: sincronizar cada registro nuevo en auth.users → public.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contact_email text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'contact_email', '')), '');
begin
  insert into public.users (id, username, email, first_name, last_name)
  values (
    new.id,
    lower(trim(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)))),
    v_contact_email,
    trim(coalesce(new.raw_user_meta_data ->> 'first_name', '')),
    trim(coalesce(new.raw_user_meta_data ->> 'last_name', ''))
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5) Limpiar TODAS las políticas RLS viejas/duplicadas --------------------
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('users', 'projects', 'epics', 'stories', 'tasks')
  loop
    execute format('drop policy if exists %I on %I.%I;', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 6) Índices para consultas y predicados RLS ------------------------------
create index if not exists idx_projects_owner on public.projects (owner);
create index if not exists idx_epics_project_id on public.epics (project_id);
create index if not exists idx_stories_epic_id on public.stories (epic_id);
create index if not exists idx_tasks_story_id on public.tasks (story_id);

-- 7) Activar RLS y definir políticas limpias en las 5 tablas --------------

-- 7a. public.users (perfiles sin contraseña)
alter table public.users enable row level security;

create policy "users_select_accessible" on public.users
  for select to authenticated
  using (
    (select auth.uid()) = id
    or exists (
      select 1 from public.projects p
      where p.owner::text = users.id::text
         or coalesce(to_jsonb(p.members), '[]'::jsonb) ? users.id::text
    )
  );

create policy "users_update_own" on public.users
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 7b. public.projects (dueño o miembro)
alter table public.projects enable row level security;

create policy "projects_select" on public.projects
  for select to authenticated
  using (
    owner::text = (select auth.uid())::text
    or coalesce(to_jsonb(members), '[]'::jsonb) ? (select auth.uid())::text
  );

create policy "projects_insert" on public.projects
  for insert to authenticated
  with check (owner::text = (select auth.uid())::text);

create policy "projects_update" on public.projects
  for update to authenticated
  using (owner::text = (select auth.uid())::text)
  with check (owner::text = (select auth.uid())::text);

create policy "projects_delete" on public.projects
  for delete to authenticated
  using (owner::text = (select auth.uid())::text);

-- 7c. public.epics (heredan acceso del proyecto padre)
alter table public.epics enable row level security;

create policy "epics_all" on public.epics
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = epics.project_id))
  with check (exists (select 1 from public.projects p where p.id = epics.project_id));

-- 7d. public.stories (heredan acceso de la épica padre)
alter table public.stories enable row level security;

create policy "stories_all" on public.stories
  for all to authenticated
  using (exists (select 1 from public.epics e where e.id = stories.epic_id))
  with check (exists (select 1 from public.epics e where e.id = stories.epic_id));

-- 7e. public.tasks (heredan acceso de la historia padre)
alter table public.tasks enable row level security;

create policy "tasks_all" on public.tasks
  for all to authenticated
  using (exists (select 1 from public.stories s where s.id = tasks.story_id))
  with check (exists (select 1 from public.stories s where s.id = tasks.story_id));

-- 8) Permisos: bloquear anon y habilitar solo authenticated ---------------
revoke all on public.users, public.projects, public.epics, public.stories, public.tasks from anon;
grant select, update on public.users to authenticated;
grant select, insert, update, delete on public.projects, public.epics, public.stories, public.tasks to authenticated;
