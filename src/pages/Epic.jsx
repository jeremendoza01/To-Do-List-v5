import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { StoryCard } from "../components/StoryCard/StoryCard";
import "./styles/styles-Epic.css";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { useFetchEpicsById } from "../hooks/hookEpicsById";
import { useFetchStoriesEpic } from "../hooks/hookStoriesEpic";
import { useAuth } from "../auth/useAuth";
import { supabase } from "../utils/supabase";

export const Epic = () => {
    const { epicId, projectId } = useParams();
    const { user } = useAuth();
    const { data: epic, loading: loadingEpics } = useFetchEpicsById(epicId);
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
    const [submitting, setSubmitting] = useState(false);

    const handleCreateStory = async (e) => {
        e.preventDefault();
        if (!storyName.trim() || !epicId) return;
        setSubmitting(true);

        const { error } = await supabase.from("stories").insert([
            {
                epic_id: epicId,
                name: storyName.trim(),
                description: storyDesc.trim() || "Sin descripción",
                icon: "📝",
                owner: user?._id || null,
                assigned_to: user?._id ? [String(user._id)] : [],
                status: storyStatus,
                points: Number(storyPoints) || 0,
            },
        ]);

        if (!error) {
            setStoryName("");
            setStoryDesc("");
            setShowStoryForm(false);
            refetchStories();
        }
        setSubmitting(false);
    };

    return (
        <>
            <NavbarLogged />
            <div className="container-epic">
                <nav className="breadcrumb-nav">
                    <Link to="/home">Panel</Link>
                    <span>/</span>
                    <Link to="/my-projects">Mis Proyectos</Link>
                    {projectId && (
                        <>
                            <span>/</span>
                            <Link to={`/my-projects/${projectId}`}>Proyecto</Link>
                        </>
                    )}
                    <span>/</span>
                    <span className="current">{epic?.name || "Épica"}</span>
                </nav>
                {loadingEpics ? (
                    <LoadingScreen inline message="Cargando detalles de la épica..." />
                ) : (
                    <div className="div-epic">
                        <div>
                            <span className="badge-label">Épica</span>
                            {epic && (
                                <div className="div-name-epic">
                                    <h1 className="h2-descripcion">
                                        {epic.icon || "📌"} {epic.name}
                                    </h1>
                                    <p>{epic.description}</p>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setShowStoryForm(!showStoryForm)}
                        >
                            {showStoryForm ? "Cancelar" : "+ Nueva Historia"}
                        </button>
                    </div>
                )}

                {showStoryForm && (
                    <form className="creation-card-form" onSubmit={handleCreateStory}>
                        <h3>Crear Nueva Historia en esta Épica</h3>
                        <div className="form-row-grid">
                            <div className="form-field">
                                <label>Título de la Historia</label>
                                <input
                                    type="text"
                                    placeholder="Ej. Diseñar vista de perfil"
                                    value={storyName}
                                    onChange={(e) => setStoryName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-field">
                                <label>Estado</label>
                                <select
                                    value={storyStatus}
                                    onChange={(e) => setStoryStatus(e.target.value)}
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
                                    value={storyPoints}
                                    onChange={(e) => setStoryPoints(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="form-field">
                            <label>Descripción</label>
                            <input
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
                                    projectId={projectId}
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
            </div>
        </>
    );
};
