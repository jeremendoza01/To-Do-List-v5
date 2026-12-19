import { useCallback, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { ConfirmModal } from "../components/ConfirmModal/ConfirmModal";
import { useFetchStoryById } from "../hooks/hookStoriesById";
import { useFetchUsersById } from "../hooks/hookUsersById";
import { useFetchTasksStory } from "../hooks/hookTasksStory";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { useToast } from "../toast/useToast";
import { TaskList } from "../components/Task/TaskList";
import { TaskModal } from "../components/Task/TaskModal";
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
    const { showToast } = useToast();

    const { data: story, loading: loadingStory, refetch: refetchStory } = useFetchStoryById(storyId);
    const ownerId = useMemo(() => story?.owner, [story]);
    const assignedToIds = useMemo(() => story?.assignedTo || [], [story]);
    const { data: owner, loading: loadingOwner } = useFetchUsersById(ownerId);
    const { data: assigned, loading: loadingAssigned } = useFetchUsersById(assignedToIds);
    const { data: tasks, loading: loadingTasks, refetch } = useFetchTasksStory(storyId);

    const [selectedTask, setSelectedTask] = useState(null);
    const [taskModalMode, setTaskModalMode] = useState(null);
    const [newTaskName, setNewTaskName] = useState("");
    const [newTaskDescription, setNewTaskDescription] = useState("");
    const [taskSubmitting, setTaskSubmitting] = useState(false);
    const [taskModalError, setTaskModalError] = useState("");

    const [showEditStoryForm, setShowEditStoryForm] = useState(false);
    const [editStoryName, setEditStoryName] = useState("");
    const [editStoryDesc, setEditStoryDesc] = useState("");
    const [editStoryStatus, setEditStoryStatus] = useState("Por hacer");
    const [editStoryPoints, setEditStoryPoints] = useState(0);

    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmLoading, setConfirmLoading] = useState(false);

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
            showToast(`Estado actualizado a "${newStatus}"`);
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
            showToast("Historia actualizada");
            refetchStory({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo actualizar la historia.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteStory = () => {
        if (!storyId) return;
        setConfirmAction({ type: "story" });
    };

    const handleCloseTaskModal = useCallback(() => {
        setTaskModalMode(null);
        setSelectedTask(null);
        setNewTaskName("");
        setNewTaskDescription("");
        setTaskModalError("");
    }, []);

    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!storyId || !newTaskName.trim()) return;
        setTaskSubmitting(true);
        setTaskModalError("");

        try {
            await apiClient.post(`/stories/${storyId}/tasks`, {
                name: newTaskName.trim(),
                description: (newTaskDescription || "").trim(),
                done: false,
            });

            handleCloseTaskModal();
            showToast("Tarea creada");
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al agregar la tarea:", err);
            setTaskModalError(err.message || "No se pudo agregar la tarea.");
        } finally {
            setTaskSubmitting(false);
        }
    };

    const handleOpenAddTask = () => {
        setSelectedTask(null);
        setNewTaskName("");
        setNewTaskDescription("");
        setTaskModalError("");
        setTaskModalMode("create");
    };

    const handleEditTask = (task) => {
        setSelectedTask(task);
        setNewTaskName(task.name || "");
        setNewTaskDescription(task.description || "");
        setTaskModalError("");
        setTaskModalMode("edit");
    };

    const handleUpdateTask = async (e) => {
        e.preventDefault();
        if (!selectedTask || !newTaskName.trim()) return;
        setTaskSubmitting(true);
        setTaskModalError("");

        try {
            await apiClient.patch(`/tasks/${selectedTask._id}`, {
                name: newTaskName.trim(),
                description: (newTaskDescription || "").trim(),
            });

            handleCloseTaskModal();
            showToast("Tarea actualizada");
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al actualizar la tarea:", err);
            setTaskModalError(err.message || "No se pudo actualizar la tarea.");
        } finally {
            setTaskSubmitting(false);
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

    const handleDeleteTask = (taskId) => {
        setConfirmAction({ type: "task", taskId });
    };

    const handleConfirmDelete = async () => {
        if (!confirmAction) return;
        setConfirmLoading(true);
        setActionError("");

        if (confirmAction.type === "story") {
            setSubmitting(true);
            try {
                await apiClient.delete(`/stories/${storyId}`);
                setConfirmAction(null);
                showToast("Historia eliminada");
                navigateBackAfterDelete();
            } catch (err) {
                setConfirmAction(null);
                setActionError(err.message || "No se pudo eliminar la historia.");
                setSubmitting(false);
            } finally {
                setConfirmLoading(false);
            }
            return;
        }

        if (confirmAction.type === "task") {
            try {
                await apiClient.delete(`/tasks/${confirmAction.taskId}`);
                setConfirmAction(null);
                showToast("Tarea eliminada");
                refetch({ silent: true });
            } catch (err) {
                console.error("Error al eliminar la tarea:", err);
                setConfirmAction(null);
                setActionError(err.message || "No se pudo eliminar la tarea.");
            } finally {
                setConfirmLoading(false);
            }
        }
    };

    return (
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
                                    <label htmlFor="story-status-select">Estado:</label>
                                    <select
                                        id="story-status-select"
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
                                        <label htmlFor="edit-story-title">Título</label>
                                        <input
                                            id="edit-story-title"
                                            type="text"
                                            value={editStoryName}
                                            onChange={(e) => setEditStoryName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="edit-story-status">Estado</label>
                                        <select
                                            id="edit-story-status"
                                            value={editStoryStatus}
                                            onChange={(e) => setEditStoryStatus(e.target.value)}
                                        >
                                            <option value="Por hacer">Por hacer</option>
                                            <option value="En progreso">En progreso</option>
                                            <option value="Finalizada">Finalizada</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="edit-story-points">Puntos</label>
                                        <input
                                            id="edit-story-points"
                                            type="number"
                                            min="0"
                                            max="21"
                                            value={editStoryPoints}
                                            onChange={(e) => setEditStoryPoints(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label htmlFor="edit-story-desc">Descripción</label>
                                    <input
                                        id="edit-story-desc"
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

                            <TaskModal
                                isOpen={Boolean(taskModalMode)}
                                mode={taskModalMode || "create"}
                                name={newTaskName}
                                description={newTaskDescription}
                                onNameChange={setNewTaskName}
                                onDescriptionChange={setNewTaskDescription}
                                onSubmit={taskModalMode === "edit" ? handleUpdateTask : handleAddTask}
                                onClose={handleCloseTaskModal}
                                submitting={taskSubmitting}
                                error={taskModalError}
                            />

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

                <ConfirmModal
                    isOpen={Boolean(confirmAction)}
                    title={confirmAction?.type === "story" ? "Eliminar historia" : "Eliminar tarea"}
                    message={
                        confirmAction?.type === "story"
                            ? "¿Seguro que querés eliminar esta historia de usuario y todas sus tareas?"
                            : "¿Seguro que querés eliminar esta tarea?"
                    }
                    confirmLabel="Sí, eliminar"
                    variant="danger"
                    loading={confirmLoading}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setConfirmAction(null)}
                />
            </div>
    );
};
