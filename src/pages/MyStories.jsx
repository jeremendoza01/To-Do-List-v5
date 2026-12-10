import { useCallback, useEffect, useState } from "react";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import "../pages/styles/styles-MyStories.css";
import { StoryCard } from "../components/StoryCard/StoryCard";
import { useFetchStories } from "../hooks/hookStories";
import { useAuth } from "../auth/useAuth";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { apiClient } from "../services/apiClient";

const MY_STORIES_EVENTS = [
    "PROJECT_CREATED",
    "PROJECT_DELETED",
    "EPIC_CREATED",
    "EPIC_UPDATED",
    "EPIC_DELETED",
    "STORY_CREATED",
    "STORY_UPDATED",
    "STORY_DELETED",
];

export const MyStories = () => {
    const { isAuthenticated } = useAuth();
    const { data: storiesData = [], loading: loadingStories, refetch } = useFetchStories();

    const [showForm, setShowForm] = useState(false);
    const [epics, setEpics] = useState([]);
    const [selectedEpicId, setSelectedEpicId] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("Por hacer");
    const [points, setPoints] = useState(3);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    const fetchEpicsList = useCallback(async () => {
        if (!isAuthenticated) return;
        try {
            const { data = [] } = await apiClient.get("/epics?page=1&limit=100");
            setEpics(data);
            setSelectedEpicId((current) => {
                if (current && data.some((ep) => ep.id === current)) return current;
                return data[0]?.id || "";
            });
        } catch (err) {
            console.error("Error al cargar épicas:", err);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        fetchEpicsList();
    }, [fetchEpicsList]);

    useRealtimeEvent(MY_STORIES_EVENTS, (event) => {
        if (event.type.startsWith("EPIC_") || event.type.startsWith("PROJECT_")) {
            fetchEpicsList();
        }
        refetch({ silent: true });
    });

    const handleCreateStory = async (e) => {
        e.preventDefault();
        if (!name.trim() || !selectedEpicId) return;
        setSubmitting(true);
        setFormError("");

        try {
            await apiClient.post(`/epics/${selectedEpicId}/stories`, {
                name: name.trim(),
                description: description.trim() || "Sin descripción",
                icon: "📝",
                status,
                points: Number(points) || 0,
            });

            setName("");
            setDescription("");
            setShowForm(false);
            refetch({ silent: true });
        } catch (err) {
            setFormError(err.message || "No se pudo crear la historia.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <NavbarLogged />
            <div className="page-container">
                <div className="page-header-card">
                    <div>
                        <h1 className="page-title">Historias de Usuario</h1>
                        <p className="page-subtitle">
                            Consulta y crea historias de usuario para organizar tus tareas.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                            setFormError("");
                            setShowForm(!showForm);
                        }}
                    >
                        {showForm ? "Cancelar" : "+ Nueva Historia"}
                    </button>
                </div>

                {formError && <div className="form-error-banner">{formError}</div>}

                {showForm && (
                    <form className="creation-card-form" onSubmit={handleCreateStory}>
                        <h3>Crear Nueva Historia</h3>
                        {epics.length === 0 ? (
                            <p>Crea primero un proyecto desde Mis Proyectos.</p>
                        ) : (
                            <>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label>Épica asociada</label>
                                        <select
                                            value={selectedEpicId}
                                            onChange={(e) => setSelectedEpicId(e.target.value)}
                                            required
                                        >
                                            {epics.map((ep) => (
                                                <option key={ep.id} value={ep.id}>
                                                    {ep.icon || "📌"} {ep.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label>Título de la Historia</label>
                                        <input
                                            type="text"
                                            placeholder="Ej. Exportación de reportes en PDF"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Estado</label>
                                        <select
                                            value={status}
                                            onChange={(e) => setStatus(e.target.value)}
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
                                            min="1"
                                            max="21"
                                            value={points}
                                            onChange={(e) => setPoints(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label>Descripción</label>
                                    <input
                                        type="text"
                                        placeholder="Describe el requerimiento o historia..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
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
                                        onClick={() => setShowForm(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </>
                        )}
                    </form>
                )}

                {loadingStories ? (
                    <LoadingScreen inline message="Cargando historias de usuario..." />
                ) : storiesData.length > 0 ? (
                    <div className="stories-grid">
                        {storiesData.map((story) => (
                            <StoryCard
                                key={story._id}
                                story={story}
                                epicId={story.epic}
                                projectId={story.project_id}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="empty-state-card">
                        <p>No hay historias de usuario registradas todavía.</p>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setShowForm(true)}
                        >
                            + Crear Nueva Historia
                        </button>
                    </div>
                )}
            </div>
        </>
    );
};
