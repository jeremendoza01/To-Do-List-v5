import { supabase } from "./supabase";

/**
 * Crea un proyecto de ejemplo completo (épicas, historias y tareas)
 * exclusivamente dentro del entorno del usuario activo.
 */
export const createSampleProject = async (user) => {
    const userId = String(user?._id || user?.id);

    const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert([
            {
                name: "Proyecto de Ejemplo: App de Tareas",
                description: "Proyecto de demostración con épicas, historias y tareas ya cargadas.",
                icon: "🚀",
                owner: userId,
                members: [userId],
            },
        ])
        .select()
        .single();
    if (projectError) throw projectError;

    const { data: epics, error: epicsError } = await supabase
        .from("epics")
        .insert([
            { project_id: project.id, name: "Autenticación", description: "Registro e inicio de sesión de usuarios", icon: "🔐" },
            { project_id: project.id, name: "Gestión de Tareas", description: "Crear, editar y completar tareas", icon: "✅" },
        ])
        .select();
    if (epicsError) throw epicsError;

    const [authEpic, tasksEpic] = epics;
    const buildStory = (epic, name, description, status, points) => ({
        epic_id: epic.id,
        name,
        description,
        icon: "📝",
        owner: userId,
        assigned_to: [userId],
        status,
        points,
    });

    const { data: stories, error: storiesError } = await supabase
        .from("stories")
        .insert([
            buildStory(authEpic, "Registro de usuario", "Como visitante quiero crear una cuenta para guardar mis proyectos", "Finalizada", 3),
            buildStory(authEpic, "Inicio de sesión", "Como usuario quiero ingresar con mi usuario y contraseña", "En progreso", 2),
            buildStory(tasksEpic, "Crear y editar tareas", "Como usuario quiero administrar las tareas de una historia", "Por hacer", 5),
        ])
        .select();
    if (storiesError) throw storiesError;

    const [registerStory, loginStory, manageStory] = stories;
    const { error: tasksError } = await supabase.from("tasks").insert([
        { story_id: registerStory.id, name: "Diseñar formulario", description: "Campos de nombre, usuario y contraseña", done: true },
        { story_id: registerStory.id, name: "Validar datos", description: "Mínimo de caracteres y confirmación de contraseña", done: true },
        { story_id: loginStory.id, name: "Maquetar pantalla de login", description: "Versión responsiva con modo noche", done: true },
        { story_id: loginStory.id, name: "Manejar errores", description: "Mostrar mensaje ante credenciales incorrectas", done: false },
        { story_id: manageStory.id, name: "Formulario de nueva tarea", description: "Nombre y descripción", done: false },
        { story_id: manageStory.id, name: "Marcar como completada", description: "Checkbox con persistencia", done: false },
    ]);
    if (tasksError) throw tasksError;

    return project;
};
