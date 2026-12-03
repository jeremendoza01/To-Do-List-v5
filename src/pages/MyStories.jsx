import { useEffect, useState } from "react";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import "../pages/styles/styles-MyStories.css";
import { StoryCard } from "../components/StoryCard/StoryCard";
import { useFetchStories } from "../hooks/hookStories";
import { useAuth } from "../auth/useAuth";
import { supabase } from "../utils/supabase";
import { fetchUserScope } from "../utils/userScope";

export const MyStories = () => {
    const { user } = useAuth();
    const { data: storiesData = [], loading: loadingStories, refetch } = useFetchStories();

    const [viewMode, setViewMode] = useState("all"); // 'all' | 'mine'
    const [showForm, setShowForm] = useState(false);
    const [epics, setEpics] = useState([]);
    const [selectedEpicId, setSelectedEpicId] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState("Por hacer");
    const [points, setPoints] = useState(3);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchUserScope(user?._id || user?.id, { epics: true })
            .then(({ epics: list }) => {
                setEpics(list);
                if (list.length > 0) setSelectedEpicId(list[0].id);
            })
            .catch((err) => console.error("Error al cargar épicas:", err));
    }, [user]);

    const handleCreateStory = async (e) => {
        e.preventDefault();
        if (!name.trim() || !selectedEpicId) return;
        setSubmitting(true);

        const { error } = await supabase.from("stories").insert([
            {
                epic_id: selectedEpicId,
                name: name.trim(),
                description: description.trim() || "Sin descripción",
                icon: "📝",
                owner: user?._id || null,
                assigned_to: user?._id ? [String(user._id)] : [],
                status,
                points: Number(points) || 0,
            },
        ]);

        if (!error) {
            setName("");
            setDescription("");
            setShowForm(false);
            refetch();
        }
        setSubmitting(false);
    };

    const filteredStories =
        viewMode === "mine"
            ? storiesData.filter((story) => String(story.owner) === String(user?._id))
            : storiesData;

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
                    <div className="stories-header-actions">
                        <div className="view-toggle-group">
                            <button
                                type="button"
                                className={`toggle-btn ${viewMode === "all" ? "active" : ""}`}
                                onClick={() => setViewMode("all")}
                            >
                                Todas ({storiesData.length})
                            </button>
                            <button
                                type="button"
                                className={`toggle-btn ${viewMode === "mine" ? "active" : ""}`}
                                onClick={() => setViewMode("mine")}
                            >
                                Creadas por mí
                            </button>
                        </div>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setShowForm(!showForm)}
                        >
                            {showForm ? "Cancelar" : "+ Nueva Historia"}
                        </button>
                    </div>
                </div>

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
                ) : filteredStories.length > 0 ? (
                    <div className="stories-grid">
                        {filteredStories.map((story) => (
                            <StoryCard key={story._id} story={story} epicId={story.epic} />
                        ))}
                    </div>
                ) : (
                    <div className="empty-state-card">
                        <p>No se encontraron historias para este filtro.</p>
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
