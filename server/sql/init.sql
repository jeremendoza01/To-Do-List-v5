-- ============================================================================
-- Task Tracker (3-Tier Architecture) — Esquema PostgreSQL idempotente
-- Cátedra: Programación Web 2026 (UNViMe)
--
-- Seguro de re-ejecutar tanto en una base PostgreSQL nueva como sobre la base
-- Supabase existente del proyecto (conserva proyectos, épicas, historias y
-- tareas previas sin pérdida de datos).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabla de usuarios -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'USER',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Adaptación idempotente si public.users existía previamente desde Supabase Auth
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'USER';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.users ALTER COLUMN email DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower
    ON public.users (lower(username));

-- Migración idempotente de contraseñas existentes desde Supabase Auth (auth.users)
-- hacia public.users.password_hash (solo se ejecuta si existe el esquema auth.users)
DO $$
BEGIN
    IF to_regclass('auth.users') IS NOT NULL THEN
        UPDATE public.users u
           SET password_hash = a.encrypted_password
          FROM auth.users a
         WHERE a.id = u.id
           AND COALESCE(u.password_hash, '') = ''
           AND COALESCE(a.encrypted_password, '') <> '';
    END IF;
END $$;

-- 2. Tabla de Refresh Tokens (Refresh Token Rotation + Reuse Detection) ------
CREATE TABLE IF NOT EXISTS public.refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    token_hash TEXT UNIQUE NOT NULL,
    family_id UUID NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    is_used BOOLEAN NOT NULL DEFAULT false,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ip_address TEXT,
    user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id
    ON public.refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family_id
    ON public.refresh_tokens (family_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at
    ON public.refresh_tokens (expires_at);

-- 3. Tabla de proyectos ------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '📁',
    owner UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    members UUID[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT '📁';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_projects_owner
    ON public.projects (owner);
CREATE INDEX IF NOT EXISTS idx_projects_created_at
    ON public.projects (created_at DESC);

-- 4. Tabla de épicas ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.epics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '📌',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.epics ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.epics ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT '📌';
ALTER TABLE public.epics ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_epics_project_id
    ON public.epics (project_id);

-- 5. Tabla de historias de usuario -------------------------------------------
CREATE TABLE IF NOT EXISTS public.stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    epic_id UUID NOT NULL REFERENCES public.epics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '📝',
    owner UUID REFERENCES public.users(id) ON DELETE SET NULL,
    assigned_to UUID[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'Por hacer',
    points INTEGER NOT NULL DEFAULT 0,
    created TIMESTAMPTZ NOT NULL DEFAULT now(),
    started TIMESTAMPTZ,
    finished TIMESTAMPTZ
);

ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT '📝';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Por hacer';
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS points INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS created TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS started TIMESTAMPTZ;
ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS finished TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_stories_epic_id
    ON public.stories (epic_id);
CREATE INDEX IF NOT EXISTS idx_stories_owner
    ON public.stories (owner);
CREATE INDEX IF NOT EXISTS idx_stories_status
    ON public.stories (status);

-- 6. Tabla de tareas ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id UUID NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    done BOOLEAN NOT NULL DEFAULT false,
    created TIMESTAMPTZ NOT NULL DEFAULT now(),
    due TIMESTAMPTZ
);

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS done BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS created TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS due TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_tasks_story_id
    ON public.tasks (story_id);
CREATE INDEX IF NOT EXISTS idx_tasks_story_done
    ON public.tasks (story_id, done);

-- 7. Endurecimiento de seguridad para Supabase (0 alertas en Security Advisor)
--    Como ahora la base solo se accede desde el backend Node/Express vía `pg`
--    (rol `postgres`), cerramos el acceso público de la Data API (PostgREST)
--    activando RLS sin políticas públicas y revocando permisos a `anon`/`authenticated`.
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Quitar trigger/función legados de Supabase Auth si quedaron de la versión anterior
    IF to_regclass('auth.users') IS NOT NULL THEN
        DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    END IF;
    DROP FUNCTION IF EXISTS public.handle_new_user();

    -- Limpiar políticas RLS legadas en las tablas de public
    FOR r IN
        SELECT schemaname, tablename, policyname
          FROM pg_policies
         WHERE schemaname = 'public'
           AND tablename IN ('users', 'refresh_tokens', 'projects', 'epics', 'stories', 'tasks')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', r.policyname, r.schemaname, r.tablename);
    END LOOP;

    -- Activar RLS en las 6 tablas para evitar exposición accidental vía PostgREST
    ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.refresh_tokens ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.epics ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

    -- Revocar permisos directos de los roles públicos de Supabase (si existen)
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON public.users, public.refresh_tokens, public.projects, public.epics, public.stories, public.tasks FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON public.users, public.refresh_tokens, public.projects, public.epics, public.stories, public.tasks FROM authenticated;
    END IF;
END $$;
