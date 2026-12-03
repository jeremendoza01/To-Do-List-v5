import { supabase } from "./supabase";

const toIds = (value) => (Array.isArray(value) ? value : value ? [value] : []).map(String);

/**
 * Devuelve solo los datos a los que el usuario tiene acceso:
 * proyectos propios o donde es miembro, y sus épicas, historias y tareas.
 * Un usuario nuevo obtiene todo vacío.
 */
export const fetchUserScope = async (userId, { epics = false, stories = false, tasks = false } = {}) => {
    const empty = { projects: [], epics: [], stories: [], tasks: [] };
    if (!userId) return empty;

    const id = String(userId);
    const { data: allProjects, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });
    if (error) throw error;

    const projects = (allProjects || []).filter(
        (p) => String(p.owner) === id || toIds(p.members).includes(id)
    );
    const scope = { ...empty, projects };
    if (!(epics || stories || tasks) || projects.length === 0) return scope;

    const { data: allEpics } = await supabase
        .from("epics")
        .select("*")
        .in("project_id", projects.map((p) => p.id))
        .order("created_at", { ascending: false });
    scope.epics = allEpics || [];
    if (!(stories || tasks) || scope.epics.length === 0) return scope;

    const { data: allStories } = await supabase
        .from("stories")
        .select("*")
        .in("epic_id", scope.epics.map((e) => e.id))
        .order("created", { ascending: false });
    scope.stories = allStories || [];
    if (!tasks || scope.stories.length === 0) return scope;

    const { data: allTasks } = await supabase
        .from("tasks")
        .select("*")
        .in("story_id", scope.stories.map((s) => s.id))
        .order("created", { ascending: false });
    scope.tasks = allTasks || [];
    return scope;
};
