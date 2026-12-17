import { useCallback, useEffect, useMemo, useState } from "react";
import { HiOutlineSearch, HiOutlineX } from "react-icons/hi";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import "../pages/styles/styles-MyStories.css";
import { StoryCard } from "../components/StoryCard/StoryCard";
import { useFetchStories } from "../hooks/hookStories";
import { useAuth } from "../auth/useAuth";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { useToast } from "../toast/useToast";
import { apiClient } from "../services/apiClient";
import { getStoryStatusMeta } from "../utils/statusHelpers";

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
    const { showToast } = useToast();

    const [showForm, setShowForm] = useState(false);
    const [statusFilter, setStatusFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [epics, setEpics] = useState([]);
    const [selectedEpicId, setSelectedEpicId] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("Por hacer");
    const [points, setPoints] = useState(3);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    const statusCounts = useMemo(() => {
        const counts = { all: storiesData.length, todo: 0, progress: 0, done: 0 };
        for (const story of storiesData) {
            const key = getStoryStatusMeta(story.status).key;
            if (counts[key] !== undefined) counts[key] += 1;
        }
        return counts;
    }, [storiesData]);

    const filteredStories = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return storiesData.filter((story) => {
            if (statusFilter !== "all" && getStoryStatusMeta(story.status).key !== statusFilter) {
                return false;
            }
            if (!query) return true;
            return (
                String(story.name || "").toLowerCase().includes(query) ||
                String(story.description || "").toLowerCase().includes(query)
            );
        });
    }, [storiesData, statusFilter, searchQuery]);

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
            showToast("Historia creada correctamente");
            refetch({ silent: true });
        } catch (err) {
            setFormError(err.message || "No se pudo crear la historia.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="page-container">
                <div className="page-header-card">
                    <div>
                        <h1 className="page-title">Historias de Usuario</h1>
                        <p className="page-subtitle">
                            Consultá, filtrá y creá historias de usuario para organizar tus tareas.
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
                            <p>Creá primero un proyecto desde Mis Proyectos.</p>
                        ) : (
                            <>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label htmlFor="mystory-epic">Épica asociada</label>
                                        <select
                                            id="mystory-epic"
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
                                        <label htmlFor="mystory-title">Título de la Historia</label>
                                        <input
                                            id="mystory-title"
                                            type="text"
                                            placeholder="Ej. Exportación de reportes en PDF"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="mystory-status">Estado</label>
                                        <select
                                            id="mystory-status"
                                            value={status}
                                            onChange={(e) => setStatus(e.target.value)}
                                        >
                                            <option value="Por hacer">Por hacer</option>
                                            <option value="En progreso">En progreso</option>
                                            <option value="Finalizada">Finalizada</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="mystory-points">Puntos</label>
                                        <input
                                            id="mystory-points"
                                            type="number"
                                            min="1"
                                            max="21"
                                            value={points}
                                            onChange={(e) => setPoints(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label htmlFor="mystory-desc">Descripción</label>
                                    <input
                                        id="mystory-desc"
                                        type="text"
                                        placeholder="Describí el requerimiento o historia..."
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
                    <>
                        <div className="list-toolbar">
                            <div
                                className="segmented-tabs"
                                role="tablist"
                                aria-label="Filtrar historias por estado"
                            >
                                {[
                                    { key: "all", label: "Todas" },
                                    { key: "todo", label: "Por hacer" },
                                    { key: "progress", label: "En progreso" },
                                    { key: "done", label: "Finalizadas" },
                                ].map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={statusFilter === tab.key}
                                        className={`segmented-tab ${statusFilter === tab.key ? "is-active" : ""}`}
                                        onClick={() => setStatusFilter(tab.key)}
                                    >
                                        <span>{tab.label}</span>
                                        <span className="segmented-tab-count">
                                            {statusCounts[tab.key]}
                                        </span>
                                    </button>
                                ))}
                            </div>

                            <div className="search-input-box">
                                <span className="search-input-icon" aria-hidden="true">
                                    <HiOutlineSearch />
                                </span>
                                <input
                                    id="stories-search"
                                    type="search"
                                    className="search-input"
                                    aria-label="Buscar historias"
                                    placeholder="Buscar historias por título o descripción..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        className="search-clear-btn"
                                        onClick={() => setSearchQuery("")}
                                        aria-label="Limpiar búsqueda"
                                    >
                                        <HiOutlineX />
                                    </button>
                                )}
                            </div>
                        </div>

                        {filteredStories.length > 0 ? (
                            <div className="stories-grid">
                                {filteredStories.map((story) => (
                                    <StoryCard
                                        key={story._id}
                                        story={story}
                                        epicId={story.epic}
                                        projectId={story.project_id}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="empty-search-state">
                                <p>
                                    No hay historias que coincidan con los filtros aplicados.
                                </p>
                                <button
                                    type="button"
                                    className="btn-outline"
                                    onClick={() => {
                                        setStatusFilter("all");
                                        setSearchQuery("");
                                    }}
                                >
                                    Limpiar filtros
                                </button>
                            </div>
                        )}
                    </>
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
    );
};
