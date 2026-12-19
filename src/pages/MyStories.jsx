import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    HiOutlineSearch,
    HiOutlineX,
    HiOutlineViewGrid,
    HiOutlineViewBoards,
    HiArrowLeft,
    HiArrowRight,
} from "react-icons/hi";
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

const KANBAN_COLUMNS = [
    { key: "todo", title: "Por hacer", statusValue: "Por hacer", className: "status-todo" },
    { key: "progress", title: "En progreso", statusValue: "En progreso", className: "status-progress" },
    { key: "done", title: "Finalizadas", statusValue: "Finalizada", className: "status-done" },
];

const VALID_STATUS_FILTERS = new Set(["all", "todo", "progress", "done"]);

export const MyStories = () => {
    const { isAuthenticated } = useAuth();
    const { data: storiesData = [], loading: loadingStories, refetch } = useFetchStories();
    const { showToast } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();

    const [showForm, setShowForm] = useState(false);
    const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'kanban'
    const [statusFilter, setStatusFilter] = useState(() => {
        const param = searchParams.get("status");
        return VALID_STATUS_FILTERS.has(param) ? param : "all";
    });
    const [searchQuery, setSearchQuery] = useState("");
    const [updatingStoryId, setUpdatingStoryId] = useState(null);
    const [draggedStoryId, setDraggedStoryId] = useState(null);
    const [dragOverCol, setDragOverCol] = useState(null);
    const [epics, setEpics] = useState([]);
    const [selectedEpicId, setSelectedEpicId] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("Por hacer");
    const [points, setPoints] = useState(3);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    useEffect(() => {
        const param = searchParams.get("status");
        if (param && VALID_STATUS_FILTERS.has(param)) {
            setStatusFilter(param);
            setSearchParams({}, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const statusCounts = useMemo(() => {
        const counts = { all: storiesData.length, todo: 0, progress: 0, done: 0 };
        for (const story of storiesData) {
            const key = getStoryStatusMeta(story.status).key;
            if (counts[key] !== undefined) counts[key] += 1;
        }
        return counts;
    }, [storiesData]);

    const searchFilteredStories = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return storiesData;
        return storiesData.filter(
            (story) =>
                String(story.name || "").toLowerCase().includes(query) ||
                String(story.description || "").toLowerCase().includes(query)
        );
    }, [storiesData, searchQuery]);

    const filteredStories = useMemo(() => {
        if (statusFilter === "all") return searchFilteredStories;
        return searchFilteredStories.filter(
            (story) => getStoryStatusMeta(story.status).key === statusFilter
        );
    }, [searchFilteredStories, statusFilter]);

    const kanbanColumnsData = useMemo(() => {
        const grouped = { todo: [], progress: [], done: [] };
        for (const story of searchFilteredStories) {
            const key = getStoryStatusMeta(story.status).key;
            if (grouped[key]) grouped[key].push(story);
        }
        return grouped;
    }, [searchFilteredStories]);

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

    const handleQuickStatusChange = async (story, nextStatus) => {
        if (!story?._id || updatingStoryId === story._id) return;
        const currentMeta = getStoryStatusMeta(story.status);
        const targetMeta = getStoryStatusMeta(nextStatus);
        if (currentMeta.key === targetMeta.key) return;

        setUpdatingStoryId(story._id);
        try {
            await apiClient.patch(`/stories/${story._id}`, { status: nextStatus });
            showToast(`Historia movida a "${nextStatus}"`);
            refetch({ silent: true });
        } catch (err) {
            showToast(err.message || "No se pudo actualizar el estado.", "error");
        } finally {
            setUpdatingStoryId(null);
        }
    };

    const handleCardDragStart = (event, storyId) => {
        setDraggedStoryId(storyId);
        event.dataTransfer.setData("text/plain", storyId);
        event.dataTransfer.effectAllowed = "move";
    };

    const handleCardDragEnd = () => {
        setDraggedStoryId(null);
        setDragOverCol(null);
    };

    const handleColumnDragOver = (event, colKey) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (dragOverCol !== colKey) {
            setDragOverCol(colKey);
        }
    };

    const handleColumnDrop = (event, col) => {
        event.preventDefault();
        const storyId = event.dataTransfer.getData("text/plain") || draggedStoryId;
        setDraggedStoryId(null);
        setDragOverCol(null);
        if (!storyId) return;

        const targetStory = storiesData.find((s) => s._id === storyId);
        if (targetStory) {
            handleQuickStatusChange(targetStory, col.statusValue);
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
                        <div className="list-toolbar stories-toolbar">
                            <div className="stories-toolbar-left">
                                <div
                                    className="view-mode-switch"
                                    role="group"
                                    aria-label="Modo de visualización"
                                >
                                    <button
                                        type="button"
                                        className={`view-mode-btn ${viewMode === "grid" ? "is-active" : ""}`}
                                        onClick={() => setViewMode("grid")}
                                        aria-pressed={viewMode === "grid"}
                                    >
                                        <HiOutlineViewGrid aria-hidden="true" />
                                        <span>Grilla</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`view-mode-btn ${viewMode === "kanban" ? "is-active" : ""}`}
                                        onClick={() => setViewMode("kanban")}
                                        aria-pressed={viewMode === "kanban"}
                                    >
                                        <HiOutlineViewBoards aria-hidden="true" />
                                        <span>Tablero</span>
                                    </button>
                                </div>

                                {viewMode === "grid" && (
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
                                )}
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

                        {viewMode === "kanban" ? (
                            searchFilteredStories.length > 0 ? (
                                <div className="kanban-board">
                                    {KANBAN_COLUMNS.map((col, colIndex) => {
                                        const colStories = kanbanColumnsData[col.key] || [];
                                        const prevCol = colIndex > 0 ? KANBAN_COLUMNS[colIndex - 1] : null;
                                        const nextCol =
                                            colIndex < KANBAN_COLUMNS.length - 1
                                                ? KANBAN_COLUMNS[colIndex + 1]
                                                : null;

                                        return (
                                            <section
                                                key={col.key}
                                                className={`kanban-column ${col.className} ${dragOverCol === col.key ? "is-drag-over" : ""}`}
                                                onDragOver={(e) => handleColumnDragOver(e, col.key)}
                                                onDragLeave={() => setDragOverCol((curr) => (curr === col.key ? null : curr))}
                                                onDrop={(e) => handleColumnDrop(e, col)}
                                            >
                                                <header className="kanban-column-header">
                                                    <div className="kanban-column-title-group">
                                                        <span className={`kanban-dot ${col.className}`} />
                                                        <h2 className="kanban-column-title">{col.title}</h2>
                                                    </div>
                                                    <span className="kanban-column-count">
                                                        {colStories.length}
                                                    </span>
                                                </header>

                                                <div className="kanban-column-body">
                                                    {colStories.length > 0 ? (
                                                        colStories.map((story) => {
                                                            const storyPath =
                                                                story.project_id && story.epic
                                                                    ? `/my-projects/${story.project_id}/${story.epic}/${story._id}`
                                                                    : `/my-stories/${story._id}`;
                                                            const isUpdating = updatingStoryId === story._id;

                                                            return (
                                                                <article
                                                                    key={story._id}
                                                                    className={`kanban-card ${col.className} ${draggedStoryId === story._id ? "is-dragging" : ""} ${isUpdating ? "is-updating" : ""}`}
                                                                    draggable={!isUpdating}
                                                                    onDragStart={(e) => handleCardDragStart(e, story._id)}
                                                                    onDragEnd={handleCardDragEnd}
                                                                >
                                                                    <div className="kanban-card-top">
                                                                        <span className="kanban-card-icon">
                                                                            {story.icon || "📝"}
                                                                        </span>
                                                                        <span className="kanban-card-points">
                                                                            {story.points ?? 0} pts
                                                                        </span>
                                                                    </div>

                                                                    <Link to={storyPath} className="kanban-card-main">
                                                                        <h3 className="kanban-card-title">
                                                                            {story.name}
                                                                        </h3>
                                                                        <p className="kanban-card-desc">
                                                                            {story.description || "Sin descripción"}
                                                                        </p>
                                                                    </Link>

                                                                    <div className="kanban-card-footer">
                                                                        <div className="kanban-move-actions">
                                                                            {prevCol && (
                                                                                <button
                                                                                    type="button"
                                                                                    className="kanban-move-btn"
                                                                                    disabled={isUpdating}
                                                                                    onClick={() =>
                                                                                        handleQuickStatusChange(
                                                                                            story,
                                                                                            prevCol.statusValue
                                                                                        )
                                                                                    }
                                                                                    title={`Mover a ${prevCol.statusValue}`}
                                                                                    aria-label={`Mover "${story.name}" a ${prevCol.statusValue}`}
                                                                                >
                                                                                    <HiArrowLeft aria-hidden="true" />
                                                                                </button>
                                                                            )}
                                                                            {nextCol && (
                                                                                <button
                                                                                    type="button"
                                                                                    className="kanban-move-btn"
                                                                                    disabled={isUpdating}
                                                                                    onClick={() =>
                                                                                        handleQuickStatusChange(
                                                                                            story,
                                                                                            nextCol.statusValue
                                                                                        )
                                                                                    }
                                                                                    title={`Mover a ${nextCol.statusValue}`}
                                                                                    aria-label={`Mover "${story.name}" a ${nextCol.statusValue}`}
                                                                                >
                                                                                    <HiArrowRight aria-hidden="true" />
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                        <Link
                                                                            to={storyPath}
                                                                            className="kanban-card-link"
                                                                        >
                                                                            Ver tareas →
                                                                        </Link>
                                                                    </div>
                                                                </article>
                                                            );
                                                        })
                                                    ) : (
                                                        <div className="kanban-column-empty">
                                                            Arrastrá una historia acá o movela con las flechas.
                                                        </div>
                                                    )}
                                                </div>
                                            </section>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="empty-search-state">
                                    <p>
                                        No hay historias que coincidan con «{searchQuery}».
                                    </p>
                                    <button
                                        type="button"
                                        className="btn-outline"
                                        onClick={() => setSearchQuery("")}
                                    >
                                        Limpiar búsqueda
                                    </button>
                                </div>
                            )
                        ) : filteredStories.length > 0 ? (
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
