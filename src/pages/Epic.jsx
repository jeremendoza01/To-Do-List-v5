import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { StoryCard } from "../components/StoryCard/StoryCard";
import "./styles/styles-Epic.css";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { ConfirmModal } from "../components/ConfirmModal/ConfirmModal";
import { useFetchEpicsById } from "../hooks/hookEpicsById";
import { useFetchStoriesEpic } from "../hooks/hookStoriesEpic";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { useToast } from "../toast/useToast";
import { apiClient } from "../services/apiClient";

const EPIC_PAGE_EVENTS = [
    "EPIC_UPDATED",
    "EPIC_DELETED",
    "PROJECT_DELETED",
    "STORY_CREATED",
    "STORY_UPDATED",
    "STORY_DELETED",
];

export const Epic = () => {
    const { epicId, projectId } = useParams();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { data: epic, loading: loadingEpics, refetch: refetchEpic } = useFetchEpicsById(epicId);
    const {
        data: storiesData = [],
        loading: loadingStories,
        refetch: refetchStories,
    } = useFetchStoriesEpic(epicId);

    const [showStoryForm, setShowStoryForm] = useState(false);
    const [storyName, setStoryName] = useState("");
    const [storyDesc, setStoryDesc] = useState("");
    const [storyStatus, setStoryStatus] = useState("Por hacer");
    const [storyPoints, setStoryPoints] = useState(3);

    const [showEditEpic, setShowEditEpic] = useState(false);
    const [editEpicName, setEditEpicName] = useState("");
    const [editEpicDesc, setEditEpicDesc] = useState("");
    const [editEpicIcon, setEditEpicIcon] = useState("📌");

    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const resolvedProjectId = projectId || epic?.project;

    useRealtimeEvent(EPIC_PAGE_EVENTS, (event) => {
        if (event.type === "PROJECT_DELETED" && event.payload?.id === resolvedProjectId) {
            navigate("/my-projects");
            return;
        }
        if (event.type === "EPIC_DELETED" && event.payload?.id === epicId) {
            navigate(resolvedProjectId ? `/my-projects/${resolvedProjectId}` : "/my-projects");
            return;
        }
        if (event.type === "EPIC_UPDATED" && event.payload?.id === epicId) {
            refetchEpic({ silent: true });
            return;
        }
        if (
            (event.type === "STORY_CREATED" ||
                event.type === "STORY_UPDATED" ||
                event.type === "STORY_DELETED") &&
            (!event.payload?.epic_id || event.payload.epic_id === epicId)
        ) {
            refetchStories({ silent: true });
        }
    });

    const handleOpenEditEpic = () => {
        if (!epic) return;
        setShowStoryForm(false);
        setActionError("");
        setEditEpicName(epic.name || "");
        setEditEpicDesc(epic.description || "");
        setEditEpicIcon(epic.icon || "📌");
        setShowEditEpic((prev) => !prev);
    };

    const handleUpdateEpic = async (e) => {
        e.preventDefault();
        if (!editEpicName.trim() || !epicId) return;
        setSubmitting(true);
        setActionError("");

        try {
            await apiClient.put(`/epics/${epicId}`, {
                name: editEpicName.trim(),
                description: editEpicDesc.trim() || "Sin descripción",
                icon: editEpicIcon || "📌",
            });
            setShowEditEpic(false);
            showToast("Épica actualizada");
            refetchEpic({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo actualizar la épica.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmDeleteEpic = async () => {
        if (!epicId) return;
        setSubmitting(true);
        setActionError("");
        try {
            await apiClient.delete(`/epics/${epicId}`);
            setShowDeleteConfirm(false);
            showToast("Épica eliminada");
            navigate(resolvedProjectId ? `/my-projects/${resolvedProjectId}` : "/my-projects");
        } catch (err) {
            setShowDeleteConfirm(false);
            setActionError(err.message || "No se pudo eliminar la épica.");
            setSubmitting(false);
        }
    };

    const handleCreateStory = async (e) => {
        e.preventDefault();
        if (!storyName.trim() || !epicId) return;
        setSubmitting(true);
        setActionError("");

        try {
            await apiClient.post(`/epics/${epicId}/stories`, {
                name: storyName.trim(),
                description: storyDesc.trim() || "Sin descripción",
                icon: "📝",
                status: storyStatus,
                points: Number(storyPoints) || 0,
            });

            setStoryName("");
            setStoryDesc("");
            setShowStoryForm(false);
            showToast("Historia creada correctamente");
            refetchStories({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo crear la historia.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="container-epic">
                <nav className="breadcrumb-nav">
                    <Link to="/home">Panel</Link>
                    <span>/</span>
                    <Link to="/my-projects">Mis Proyectos</Link>
                    {resolvedProjectId && (
                        <>
                            <span>/</span>
                            <Link to={`/my-projects/${resolvedProjectId}`}>Proyecto</Link>
                        </>
                    )}
                    <span>/</span>
                    <span className="current">{epic?.name || "Épica"}</span>
                </nav>
                {actionError && <div className="form-error-banner">{actionError}</div>}
                {loadingEpics ? (
                    <LoadingScreen inline message="Cargando detalles de la épica..." />
                ) : !epic ? (
                    <div className="empty-state-card">
                        <p>No se encontró la épica o no tenés permisos para acceder.</p>
                        <Link
                            to={resolvedProjectId ? `/my-projects/${resolvedProjectId}` : "/my-projects"}
                            className="btn-primary"
                        >
                            Volver al Proyecto
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="div-epic">
                            <div>
                                <span className="badge-label">Épica</span>
                                <div className="div-name-epic">
                                    <h1 className="h2-descripcion">
                                        {epic.icon || "📌"} {epic.name}
                                    </h1>
                                    <p>{epic.description}</p>
                                </div>
                            </div>
                            <div className="hero-actions-group">
                                <button
                                    type="button"
                                    className="btn-hero-secondary"
                                    onClick={handleOpenEditEpic}
                                    disabled={submitting}
                                >
                                    {showEditEpic ? "Cancelar edición" : "Editar"}
                                </button>
                                <button
                                    type="button"
                                    className="btn-hero-danger"
                                    onClick={() => setShowDeleteConfirm(true)}
                                    disabled={submitting}
                                >
                                    Eliminar
                                </button>
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={() => {
                                        setShowEditEpic(false);
                                        setActionError("");
                                        setShowStoryForm(!showStoryForm);
                                    }}
                                >
                                    {showStoryForm ? "Cancelar" : "+ Nueva Historia"}
                                </button>
                            </div>
                        </div>

                        {showEditEpic && (
                            <form className="creation-card-form" onSubmit={handleUpdateEpic}>
                                <h3>Editar Épica</h3>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label htmlFor="edit-epic-icon">Ícono</label>
                                        <select
                                            id="edit-epic-icon"
                                            value={editEpicIcon}
                                            onChange={(e) => setEditEpicIcon(e.target.value)}
                                        >
                                            <option value="📌">📌 General</option>
                                            <option value="⚡">⚡ Funcionalidad</option>
                                            <option value="📊">📊 Reportes</option>
                                            <option value="🔒">🔒 Seguridad</option>
                                            <option value="🎨">🎨 Interfaz</option>
                                            <option value="🔐">🔐 Autenticación</option>
                                            <option value="✅">✅ Tareas</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="edit-epic-name">Nombre de la Épica</label>
                                        <input
                                            id="edit-epic-name"
                                            type="text"
                                            value={editEpicName}
                                            onChange={(e) => setEditEpicName(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label htmlFor="edit-epic-desc">Descripción</label>
                                    <input
                                        id="edit-epic-desc"
                                        type="text"
                                        value={editEpicDesc}
                                        onChange={(e) => setEditEpicDesc(e.target.value)}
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
                                        onClick={() => setShowEditEpic(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}

                        {showStoryForm && (
                            <form className="creation-card-form" onSubmit={handleCreateStory}>
                                <h3>Crear Nueva Historia en esta Épica</h3>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label htmlFor="epic-story-title">Título de la Historia</label>
                                        <input
                                            id="epic-story-title"
                                            type="text"
                                            placeholder="Ej. Diseñar vista de perfil"
                                            value={storyName}
                                            onChange={(e) => setStoryName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="epic-story-status">Estado</label>
                                        <select
                                            id="epic-story-status"
                                            value={storyStatus}
                                            onChange={(e) => setStoryStatus(e.target.value)}
                                        >
                                            <option value="Por hacer">Por hacer</option>
                                            <option value="En progreso">En progreso</option>
                                            <option value="Finalizada">Finalizada</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="epic-story-points">Puntos</label>
                                        <input
                                            id="epic-story-points"
                                            type="number"
                                            min="1"
                                            max="21"
                                            value={storyPoints}
                                            onChange={(e) => setStoryPoints(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label htmlFor="epic-story-desc">Descripción</label>
                                    <input
                                        id="epic-story-desc"
                                        type="text"
                                        placeholder="Detalles de la historia de usuario..."
                                        value={storyDesc}
                                        onChange={(e) => setStoryDesc(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-actions-row">
                                    <button type="submit" className="btn-primary" disabled={submitting}>
                                        {submitting ? "Guardando..." : "Guardar Historia"}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-outline"
                                        onClick={() => setShowStoryForm(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="div-stories">
                            <h3 className="h3-historias">
                                Historias de Usuario ({storiesData.length})
                            </h3>
                            {loadingStories ? (
                                <LoadingScreen inline message="Cargando historias de la épica..." />
                            ) : storiesData.length > 0 ? (
                                <div className="link-story">
                                    {storiesData.map((story) => (
                                        <StoryCard
                                            key={story._id}
                                            story={story}
                                            epicId={epicId}
                                            projectId={resolvedProjectId}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state-card">
                                    <p>No hay historias en esta épica todavía.</p>
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        onClick={() => setShowStoryForm(true)}
                                    >
                                        + Crear Primera Historia
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}

                <ConfirmModal
                    isOpen={showDeleteConfirm}
                    title="Eliminar épica"
                    message="¿Seguro que querés eliminar esta épica? Se eliminarán también sus historias y tareas."
                    confirmLabel="Sí, eliminar"
                    variant="danger"
                    loading={submitting}
                    onConfirm={handleConfirmDeleteEpic}
                    onCancel={() => setShowDeleteConfirm(false)}
                />
            </div>
    );
};
