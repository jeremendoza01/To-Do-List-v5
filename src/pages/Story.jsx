import { useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { useFetchStoryById } from "../hooks/hookStoriesById";
import { useFetchUsersById } from "../hooks/hookUsersById";
import { useFetchTasksStory } from "../hooks/hookTasksStory";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { TaskList } from "../components/Task/TaskList";
import { apiClient } from "../services/apiClient";
import { getStoryStatusMeta } from "../utils/statusHelpers";
import "./styles/styles-Story.css";

const STORY_PAGE_EVENTS = [
    "STORY_UPDATED",
    "STORY_DELETED",
    "EPIC_DELETED",
    "PROJECT_DELETED",
    "TASK_CREATED",
    "TASK_UPDATED",
    "TASK_DELETED",
];

export const Story = () => {
    const { storyId, projectId, epicId } = useParams();
    const navigate = useNavigate();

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

    const [showEditStoryForm, setShowEditStoryForm] = useState(false);
    const [editStoryName, setEditStoryName] = useState("");
    const [editStoryDesc, setEditStoryDesc] = useState("");
    const [editStoryStatus, setEditStoryStatus] = useState("Por hacer");
    const [editStoryPoints, setEditStoryPoints] = useState(0);

    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");

    const resolvedProjectId = projectId || story?.project_id;
    const resolvedEpicId = epicId || story?.epic;

    const navigateBackAfterDelete = () => {
        if (resolvedProjectId && resolvedEpicId) {
            navigate(`/my-projects/${resolvedProjectId}/${resolvedEpicId}`);
        } else {
            navigate("/my-stories");
        }
    };

    useRealtimeEvent(STORY_PAGE_EVENTS, (event) => {
        if (event.type === "PROJECT_DELETED" && event.payload?.id === resolvedProjectId) {
            navigate("/my-projects");
            return;
        }
        if (event.type === "EPIC_DELETED" && event.payload?.id === resolvedEpicId) {
            navigate(resolvedProjectId ? `/my-projects/${resolvedProjectId}` : "/my-stories");
            return;
        }
        if (event.type === "STORY_DELETED" && event.payload?.id === storyId) {
            navigateBackAfterDelete();
            return;
        }
        if (event.type === "STORY_UPDATED" && event.payload?.id === storyId) {
            refetchStory({ silent: true });
            return;
        }
        if (
            (event.type === "TASK_CREATED" ||
                event.type === "TASK_UPDATED" ||
                event.type === "TASK_DELETED") &&
            (!event.payload?.story_id || event.payload.story_id === storyId)
        ) {
            refetch({ silent: true });
        }
    });

    const handleStatusChange = async (newStatus) => {
        if (!storyId) return;
        setActionError("");
        try {
            await apiClient.patch(`/stories/${storyId}`, { status: newStatus });
            refetchStory({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo actualizar el estado de la historia.");
        }
    };

    const handleOpenEditStory = () => {
        if (!story) return;
        setActionError("");
        setEditStoryName(story.name || "");
        setEditStoryDesc(story.description || "");
        setEditStoryStatus(story.status || "Por hacer");
        setEditStoryPoints(story.points ?? 0);
        setShowEditStoryForm((prev) => !prev);
    };

    const handleUpdateStory = async (e) => {
        e.preventDefault();
        if (!storyId || !editStoryName.trim()) return;
        setSubmitting(true);
        setActionError("");

        try {
            await apiClient.patch(`/stories/${storyId}`, {
                name: editStoryName.trim(),
                description: editStoryDesc.trim() || "Sin descripción",
                status: editStoryStatus,
                points: Number(editStoryPoints) || 0,
            });
            setShowEditStoryForm(false);
            refetchStory({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo actualizar la historia.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteStory = async () => {
        if (!storyId) return;
        const confirmed = window.confirm(
            "¿Seguro que deseas eliminar esta historia de usuario y todas sus tareas?"
        );
        if (!confirmed) return;

        setSubmitting(true);
        setActionError("");
        try {
            await apiClient.delete(`/stories/${storyId}`);
            navigateBackAfterDelete();
        } catch (err) {
            setActionError(err.message || "No se pudo eliminar la historia.");
            setSubmitting(false);
        }
    };

    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!storyId || !newTaskName.trim()) return;
        setActionError("");

        try {
            await apiClient.post(`/stories/${storyId}/tasks`, {
                name: newTaskName.trim(),
                description: newTaskDescription.trim(),
                done: false,
            });

            setShowAddTaskForm(false);
            setNewTaskName("");
            setNewTaskDescription("");
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al agregar la tarea:", err);
            setActionError(err.message || "No se pudo agregar la tarea.");
        }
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
        setActionError("");

        try {
            await apiClient.patch(`/tasks/${selectedTask._id}`, {
                name: newTaskName.trim(),
                description: newTaskDescription.trim(),
            });

            setShowEditTaskForm(false);
            setSelectedTask(null);
            setNewTaskName("");
            setNewTaskDescription("");
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al actualizar la tarea:", err);
            setActionError(err.message || "No se pudo actualizar la tarea.");
        }
    };

    const handleToggleTaskDone = async (task) => {
        setActionError("");
        try {
            await apiClient.patch(`/tasks/${task._id}`, { done: !task.done });
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al cambiar el estado de la tarea:", err);
            setActionError(err.message || "No se pudo actualizar la tarea.");
        }
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm("¿Estás seguro de que deseas eliminar esta tarea?")) return;
        setActionError("");
        try {
            await apiClient.delete(`/tasks/${taskId}`);
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al eliminar la tarea:", err);
            setActionError(err.message || "No se pudo eliminar la tarea.");
        }
    };

    return (
        <>
            <NavbarLogged />
            <div className="container-story">
                <nav className="breadcrumb-nav">
                    <Link to="/home">Panel</Link>
                    <span>/</span>
                    {resolvedProjectId && resolvedEpicId ? (
                        <>
                            <Link to="/my-projects">Mis Proyectos</Link>
                            <span>/</span>
                            <Link to={`/my-projects/${resolvedProjectId}`}>Proyecto</Link>
                            <span>/</span>
                            <Link to={`/my-projects/${resolvedProjectId}/${resolvedEpicId}`}>Épica</Link>
                        </>
                    ) : (
                        <Link to="/my-stories">Mis Historias</Link>
                    )}
                    <span>/</span>
                    <span className="current">{story?.name || "Historia"}</span>
                </nav>
                {actionError && <div className="form-error-banner">{actionError}</div>}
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
                            <div className="hero-actions-group">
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
                                <button
                                    type="button"
                                    className="btn-hero-secondary"
                                    onClick={handleOpenEditStory}
                                    disabled={submitting}
                                >
                                    {showEditStoryForm ? "Cancelar" : "Editar"}
                                </button>
                                <button
                                    type="button"
                                    className="btn-hero-danger"
                                    onClick={handleDeleteStory}
                                    disabled={submitting}
                                >
                                    Eliminar
                                </button>
                            </div>
                        </div>

                        {showEditStoryForm && (
                            <form className="creation-card-form" onSubmit={handleUpdateStory}>
                                <h3>Editar Historia de Usuario</h3>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label>Título</label>
                                        <input
                                            type="text"
                                            value={editStoryName}
                                            onChange={(e) => setEditStoryName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Estado</label>
                                        <select
                                            value={editStoryStatus}
                                            onChange={(e) => setEditStoryStatus(e.target.value)}
                                        >
                                            <option value="Por hacer">Por hacer</option>
                                            <option value="En progreso">En progreso</option>
                                            <option value="Finalizada">Finalizada</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label>Puntos</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="21"
                                            value={editStoryPoints}
                                            onChange={(e) => setEditStoryPoints(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label>Descripción</label>
                                    <input
                                        type="text"
                                        value={editStoryDesc}
                                        onChange={(e) => setEditStoryDesc(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-actions-row">
                                    <button type="submit" className="btn-primary" disabled={submitting}>
                                        {submitting ? "Guardando..." : "Guardar Cambios"}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-outline"
                                        onClick={() => setShowEditStoryForm(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}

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
                                <p className="p-estado p-estado-badge-row">
                                    <b>Estado actual:</b>{" "}
                                    {(() => {
                                        const statusMeta = getStoryStatusMeta(story.status);
                                        return (
                                            <span className={`status-badge ${statusMeta.className}`}>
                                                <span className="status-dot" />
                                                {statusMeta.label}
                                            </span>
                                        );
                                    })()}
                                </p>
                                <p className="p-estado">
                                    <b>Puntos:</b>{" "}
                                    {story.points !== null && story.points !== undefined
                                        ? `${story.points} pts`
                                        : "Sin puntos"}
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
