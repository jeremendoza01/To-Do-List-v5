import { useParams, Link } from "react-router-dom";
import { useMemo, useState } from "react";
import "../pages/styles/styles-ProjectDetails.css";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { useFetchProjectsById } from "../hooks/hookMyProjectsById";
import { useFetchEpics } from "../hooks/hookEpics";
import { useFetchUsersById } from "../hooks/hookUsersById";
import { EpicCard } from "../components/EpicCard/EpicCard";
import { supabase } from "../utils/supabase";

const ProjectDetails = () => {
    const { projectId } = useParams();

    const { data: project, loading } = useFetchProjectsById(projectId);
    const membersIds = useMemo(() => project?.members || [], [project]);
    const { data: owner, loading: loadingOwner } = useFetchUsersById(project?.owner);
    const { data: members, loading: loadingMembers } = useFetchUsersById(membersIds);
    const { data: epics, loading: loadingEpics, refetch: refetchEpics } = useFetchEpics(projectId);

    const [showEpicForm, setShowEpicForm] = useState(false);
    const [epicName, setEpicName] = useState("");
    const [epicDesc, setEpicDesc] = useState("");
    const [epicIcon, setEpicIcon] = useState("📌");
    const [submitting, setSubmitting] = useState(false);

    const handleCreateEpic = async (e) => {
        e.preventDefault();
        if (!epicName.trim() || !projectId) return;
        setSubmitting(true);

        const { error } = await supabase.from("epics").insert([
            {
                project_id: projectId,
                name: epicName.trim(),
                description: epicDesc.trim() || "Sin descripción",
                icon: epicIcon || "📌",
            },
        ]);

        if (!error) {
            setEpicName("");
            setEpicDesc("");
            setShowEpicForm(false);
            refetchEpics();
        }
        setSubmitting(false);
    };

    return (
        <>
            <NavbarLogged />
            <div className="container-project">
                <nav className="breadcrumb-nav">
                    <Link to="/home">Panel</Link>
                    <span>/</span>
                    <Link to="/my-projects">Mis Proyectos</Link>
                    <span>/</span>
                    <span className="current">{project?.name || "Detalle"}</span>
                </nav>
                {loading && <LoadingScreen inline message="Cargando detalles del proyecto..." />}
                {project && (
                    <>
                        <div className="project-hero-banner">
                            <div>
                                <span className="badge-label">Proyecto</span>
                                <h1 className="project-name">
                                    {project.icon || "📁"} {project.name}
                                </h1>
                                <p className="project-description">{project.description}</p>
                            </div>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => setShowEpicForm(!showEpicForm)}
                            >
                                {showEpicForm ? "Cancelar" : "+ Nueva Épica"}
                            </button>
                        </div>

                        <div className="project-meta-grid">
                            <div className="meta-box">
                                <span className="meta-title">Propietario</span>
                                {loadingOwner ? (
                                    <p>Cargando propietario...</p>
                                ) : owner && owner.length > 0 && owner[0]?.name ? (
                                    <strong className="project-owner-name">
                                        {owner[0].name.first} {owner[0].name.last}
                                    </strong>
                                ) : (
                                    <strong className="project-owner-name">Equipo General</strong>
                                )}
                            </div>
                            <div className="meta-box">
                                <span className="meta-title">Miembros del Proyecto</span>
                                {loadingMembers ? (
                                    <p>Cargando miembros...</p>
                                ) : members && members.length > 0 ? (
                                    <div className="member-chips">
                                        {members.map((member) => (
                                            <span key={member._id} className="member-chip">
                                                {member?.name?.first} {member?.name?.last}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <span className="meta-muted">Abierto a todos los colaboradores</span>
                                )}
                            </div>
                        </div>

                        {showEpicForm && (
                            <form className="creation-card-form" onSubmit={handleCreateEpic}>
                                <h3>Agregar Nueva Épica al Proyecto</h3>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label>Ícono</label>
                                        <select value={epicIcon} onChange={(e) => setEpicIcon(e.target.value)}>
                                            <option value="📌">📌 General</option>
                                            <option value="⚡">⚡ Funcionalidad</option>
                                            <option value="📊">📊 Reportes</option>
                                            <option value="🔒">🔒 Seguridad</option>
                                            <option value="🎨">🎨 Interfaz</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label>Nombre de la Épica</label>
                                        <input
                                            type="text"
                                            placeholder="Ej. Módulo de Facturación"
                                            value={epicName}
                                            onChange={(e) => setEpicName(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label>Descripción</label>
                                    <input
                                        type="text"
                                        placeholder="Alcance y objetivos de la épica..."
                                        value={epicDesc}
                                        onChange={(e) => setEpicDesc(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-actions-row">
                                    <button type="submit" className="btn-primary" disabled={submitting}>
                                        {submitting ? "Guardando..." : "Guardar Épica"}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-outline"
                                        onClick={() => setShowEpicForm(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="project-epics">
                            <h3 className="h3-epicas">Épicas del Proyecto ({epics?.length || 0})</h3>
                            {loadingEpics ? (
                                <LoadingScreen inline message="Cargando épicas..." />
                            ) : epics && epics.length > 0 ? (
                                <div className="epics-grid">
                                    {epics.map((epic) => (
                                        <EpicCard key={epic._id} epic={epic} />
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state-card">
                                    <p>Este proyecto aún no tiene épicas.</p>
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        onClick={() => setShowEpicForm(true)}
                                    >
                                        + Crear Primera Épica
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </>
    );
};

export default ProjectDetails;
