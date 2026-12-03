import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { useFetchStoryById } from "../hooks/hookStoriesById";
import { useFetchUsersById } from "../hooks/hookUsersById";
import { useFetchTasksStory } from "../hooks/hookTasksStory";
import { TaskList } from "../components/Task/TaskList";
import { supabase } from "../utils/supabase";
import "./styles/styles-Story.css";

export const Story = () => {
    const { storyId, projectId, epicId } = useParams();
    const { data: story, loading: loadingStory, refetch: refetchStory } = useFetchStoryById(storyId);
    const ownerId = useMemo(() => story?.owner, [story]);
    const assignedToIds = useMemo(() => story?.assignedTo || [], [story]);
    const { data: owner, loading: loadingOwner } = useFetchUsersById(ownerId);
    const { data: assigned, loading: loadingAssigned } = useFetchUsersById(assignedToIds);
    const { data: tasks, loading: loadingTasks, refetch } = useFetchTasksStory(storyId);

    const [selectedTask, setSelectedTask] = useState(null);
    const [showAddTaskForm, setShowAddTaskForm] = useState(false);
    const [newTaskName, setNewTaskName] = useState("");
    const [newTaskDescription, setNewTaskDescription] = useState("");
    const [showEditTaskForm, setShowEditTaskForm] = useState(false);

    const handleStatusChange = async (newStatus) => {
        if (!storyId) return;
        const { error } = await supabase
            .from("stories")
            .update({ status: newStatus })
            .eq("id", storyId);
        if (!error) {
            refetchStory();
        }
    };

    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!storyId || !newTaskName.trim()) return;

        const { error } = await supabase.from("tasks").insert([
            {
                name: newTaskName.trim(),
                description: newTaskDescription.trim(),
                story_id: storyId,
                done: false,
            },
        ]);

        if (error) {
            console.error("Error al agregar la tarea:", error);
            return;
        }

        setShowAddTaskForm(false);
        setNewTaskName("");
        setNewTaskDescription("");
        refetch();
    };

    const handleOpenAddTask = () => {
        setShowEditTaskForm(false);
        setSelectedTask(null);
        setNewTaskName("");
        setNewTaskDescription("");
        setShowAddTaskForm(true);
    };

    const handleEditTask = (task) => {
        setShowAddTaskForm(false);
        setSelectedTask(task);
        setNewTaskName(task.name);
        setNewTaskDescription(task.description);
        setShowEditTaskForm(true);
    };

    const handleUpdateTask = async (e) => {
        e.preventDefault();
        if (!selectedTask) return;

        const { error } = await supabase
            .from("tasks")
            .update({
                name: newTaskName.trim(),
                description: newTaskDescription.trim(),
            })
            .eq("id", selectedTask._id);

        if (error) {
            console.error("Error al actualizar la tarea:", error);
            return;
        }

        setShowEditTaskForm(false);
        setSelectedTask(null);
        setNewTaskName("");
        setNewTaskDescription("");
        refetch();
    };

    const handleToggleTaskDone = async (task) => {
        const { error } = await supabase
            .from("tasks")
            .update({ done: !task.done })
            .eq("id", task._id);
        if (!error) {
            refetch();
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (window.confirm("¿Estás seguro de que deseas eliminar esta tarea?")) {
            const { error } = await supabase
                .from("tasks")
                .delete()
                .eq("id", taskId);

            if (error) {
                console.error("Error al eliminar la tarea:", error);
                return;
            }
            refetch();
        }
    };

    return (
        <>
            <NavbarLogged />
            <div className="container-story">
                <nav className="breadcrumb-nav">
                    <Link to="/home">Panel</Link>
                    <span>/</span>
                    {projectId && epicId ? (
                        <>
                            <Link to="/my-projects">Mis Proyectos</Link>
                            <span>/</span>
                            <Link to={`/my-projects/${projectId}`}>Proyecto</Link>
                            <span>/</span>
                            <Link to={`/my-projects/${projectId}/${epicId}`}>Épica</Link>
                        </>
                    ) : (
                        <Link to="/my-stories">Mis Historias</Link>
                    )}
                    <span>/</span>
                    <span className="current">{story?.name || "Historia"}</span>
                </nav>
                {loadingStory ? (
                    <LoadingScreen inline message="Cargando detalles de la historia..." />
                ) : story ? (
                    <div>
                        <div className="story-hero-header">
                            <div>
                                <span className="badge-label">Historia de Usuario</span>
                                <h1 className="h2-name">
                                    {story.icon || "📝"} {story.name}
                                </h1>
                                <p className="p-descripcion">{story.description}</p>
                            </div>
                            <div className="story-status-control">
                                <label>Estado:</label>
                                <select
                                    value={story.status || "Por hacer"}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                >
                                    <option value="Por hacer">Por hacer</option>
                                    <option value="En progreso">En progreso</option>
                                    <option value="Finalizada">Finalizada</option>
                                </select>
                            </div>
                        </div>

                        <div className="details-grid">
                            <div className="div-property">
                                <span className="meta-title">Propietario y Esfuerzo</span>
                                <p className="p-estado">
                                    <b>Propietario:</b>{" "}
                                    {loadingOwner
                                        ? "Cargando..."
                                        : owner && owner.length > 0 && owner[0]?.name
                                          ? `${owner[0].name.first} ${owner[0].name.last}`
                                          : "Equipo General"}
                                </p>
                                <p className="p-estado">
                                    <b>Estado actual:</b> {story.status || "Por hacer"}
                                </p>
                                <p className="p-estado">
                                    <b>Puntos:</b>{" "}
                                    {story.points !== null ? `${story.points} pts` : "Sin puntos"}
                                </p>
                            </div>

                            <div className="div-data-story">
                                <span className="meta-title">Fechas</span>
                                <p className="p-estado">
                                    <b>Creación:</b>{" "}
                                    {story.created
                                        ? new Date(story.created).toLocaleDateString()
                                        : "Hoy"}
                                </p>
                                <p className="p-estado">
                                    <b>Inicio:</b>{" "}
                                    {story.started
                                        ? new Date(story.started).toLocaleDateString()
                                        : "En planificación"}
                                </p>
                                <p className="p-estado">
                                    <b>Finalización:</b>{" "}
                                    {story.finished
                                        ? new Date(story.finished).toLocaleDateString()
                                        : "Pendiente"}
                                </p>
                            </div>

                            <div className="div-users">
                                <span className="meta-title">Colaboradores Asignados</span>
                                {loadingAssigned ? (
                                    <p>Cargando asignados...</p>
                                ) : assigned && assigned.length > 0 ? (
                                    <div className="member-chips">
                                        {assigned.map((u) => (
                                            <span key={u._id} className="member-chip">
                                                {u?.name?.first} {u?.name?.last}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="p-estado">Abierta a todo el equipo</p>
                                )}
                            </div>
                        </div>

                        {/* TAREAS */}
                        <div className="div-historia">
                            <div className="tasks-section-header">
                                <h3 className="h3-historia">
                                    Tareas de la Historia ({tasks?.length || 0})
                                </h3>
                                <button
                                    type="button"
                                    className="button-add-task"
                                    onClick={handleOpenAddTask}
                                >
                                    + Agregar Tarea
                                </button>
                            </div>

                            {/* FORM AGREGAR TAREA */}
                            {showAddTaskForm && (
                                <form onSubmit={handleAddTask} className="form-add-task">
                                    <h3 className="h3-addtask">Agregar Nueva Tarea</h3>
                                    <input
                                        className="input-addtask"
                                        type="text"
                                        placeholder="Nombre de la tarea"
                                        value={newTaskName || ""}
                                        onChange={(e) => setNewTaskName(e.target.value)}
                                        required
                                    />
                                    <input
                                        className="description-addtask"
                                        placeholder="Descripción de la tarea"
                                        value={newTaskDescription || ""}
                                        onChange={(e) => setNewTaskDescription(e.target.value)}
                                        required
                                    />
                                    <div className="div-btn-add-task">
                                        <button type="submit" className="button-submit-task">
                                            Guardar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowAddTaskForm(false);
                                                setNewTaskName("");
                                                setNewTaskDescription("");
                                            }}
                                            className="button-cancel-task"
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                </form>
                            )}

                            {/* EDITAR TAREA */}
                            {showEditTaskForm && (
                                <form onSubmit={handleUpdateTask} className="form-edit-task">
                                    <h3 className="h3-edittask">Editar Tarea</h3>
                                    <input
                                        className="input-edittask"
                                        type="text"
                                        placeholder="Nombre de la tarea"
                                        value={newTaskName || ""}
                                        onChange={(e) => setNewTaskName(e.target.value)}
                                        required
                                    />
                                    <input
                                        className="description-edittask"
                                        placeholder="Descripción de la tarea"
                                        value={newTaskDescription || ""}
                                        onChange={(e) => setNewTaskDescription(e.target.value)}
                                        required
                                    />
                                    <div className="div-btn-edit-task">
                                        <button type="submit" className="button-submit-edit-task">
                                            Guardar Cambios
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowEditTaskForm(false);
                                                setSelectedTask(null);
                                                setNewTaskName("");
                                                setNewTaskDescription("");
                                            }}
                                            className="button-cancel-edit-task"
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                </form>
                            )}

                            {loadingTasks ? (
                                <LoadingScreen inline message="Cargando tareas..." />
                            ) : tasks && tasks.length > 0 ? (
                                <TaskList
                                    tasks={tasks}
                                    onToggleTask={handleToggleTaskDone}
                                    onEditTask={handleEditTask}
                                    onDeleteTask={handleDeleteTask}
                                />
                            ) : (
                                <div className="empty-state-card">
                                    <p>No hay tareas registradas en esta historia todavía.</p>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="empty-state-card">
                        Los datos de la historia no están disponibles.
                    </div>
                )}
            </div>
        </>
    );
};
