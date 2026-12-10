import { useParams, Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import "../pages/styles/styles-ProjectDetails.css";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { useAuth } from "../auth/useAuth";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { useFetchProjectsById } from "../hooks/hookMyProjectsById";
import { useFetchEpics } from "../hooks/hookEpics";
import { useFetchUsersById } from "../hooks/hookUsersById";
import { EpicCard } from "../components/EpicCard/EpicCard";
import { apiClient } from "../services/apiClient";

const PROJECT_DETAIL_EVENTS = [
    "PROJECT_UPDATED",
    "PROJECT_DELETED",
    "EPIC_CREATED",
    "EPIC_UPDATED",
    "EPIC_DELETED",
];

const ProjectDetails = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const { data: project, loading, refetch: refetchProject } = useFetchProjectsById(projectId);
    const membersIds = useMemo(() => project?.members || [], [project]);
    const { data: owner, loading: loadingOwner } = useFetchUsersById(project?.owner);
    const { data: members, loading: loadingMembers } = useFetchUsersById(membersIds);
    const { data: epics, loading: loadingEpics, refetch: refetchEpics } = useFetchEpics(projectId);

    const [showEpicForm, setShowEpicForm] = useState(false);
    const [epicName, setEpicName] = useState("");
    const [epicDesc, setEpicDesc] = useState("");
    const [epicIcon, setEpicIcon] = useState("📌");

    const [showEditProject, setShowEditProject] = useState(false);
    const [editName, setEditName] = useState("");
    const [editDesc, setEditDesc] = useState("");
    const [editIcon, setEditIcon] = useState("🚀");

    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");

    const isOwner = Boolean(project?.owner && user?.id && String(project.owner) === String(user.id));

    useRealtimeEvent(PROJECT_DETAIL_EVENTS, (event) => {
        if (event.type === "PROJECT_DELETED" && event.payload?.id === projectId) {
            navigate("/my-projects");
            return;
        }
        if (event.type === "PROJECT_UPDATED" && event.payload?.id === projectId) {
            refetchProject({ silent: true });
            return;
        }
        if (
            (event.type === "EPIC_CREATED" ||
                event.type === "EPIC_UPDATED" ||
                event.type === "EPIC_DELETED") &&
            (!event.payload?.project_id || event.payload.project_id === projectId)
        ) {
            refetchEpics({ silent: true });
        }
    });

    const handleOpenEditProject = () => {
        if (!project) return;
        setShowEpicForm(false);
        setActionError("");
        setEditName(project.name || "");
        setEditDesc(project.description || "");
        setEditIcon(project.icon || "📁");
        setShowEditProject((prev) => !prev);
    };

    const handleUpdateProject = async (e) => {
        e.preventDefault();
        if (!editName.trim() || !projectId) return;
        setSubmitting(true);
        setActionError("");

        try {
            await apiClient.put(`/projects/${projectId}`, {
                name: editName.trim(),
                description: editDesc.trim() || "Sin descripción",
                icon: editIcon || "📁",
            });
            setShowEditProject(false);
            refetchProject({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo actualizar el proyecto.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteProject = async () => {
        if (!projectId) return;
        const confirmed = window.confirm(
            "¿Seguro que deseas eliminar este proyecto? Se eliminarán todas sus épicas, historias y tareas."
        );
        if (!confirmed) return;

        setSubmitting(true);
        setActionError("");
        try {
            await apiClient.delete(`/projects/${projectId}`);
            navigate("/my-projects");
        } catch (err) {
            setActionError(err.message || "No se pudo eliminar el proyecto.");
            setSubmitting(false);
        }
    };

    const handleCreateEpic = async (e) => {
        e.preventDefault();
        if (!epicName.trim() || !projectId) return;
        setSubmitting(true);
        setActionError("");

        try {
            await apiClient.post(`/projects/${projectId}/epics`, {
                name: epicName.trim(),
                description: epicDesc.trim() || "Sin descripción",
                icon: epicIcon || "📌",
            });

            setEpicName("");
            setEpicDesc("");
            setShowEpicForm(false);
            refetchEpics({ silent: true });
        } catch (err) {
            setActionError(err.message || "No se pudo crear la épica.");
        } finally {
            setSubmitting(false);
        }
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
                {actionError && <div className="form-error-banner">{actionError}</div>}
                {loading && <LoadingScreen inline message="Cargando detalles del proyecto..." />}
                {!loading && !project && (
                    <div className="empty-state-card">
                        <p>No se encontró el proyecto o no tienes permisos para acceder.</p>
                        <Link to="/my-projects" className="btn-primary">
                            Volver a Mis Proyectos
                        </Link>
                    </div>
                )}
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
                            <div className="hero-actions-group">
                                {isOwner && (
                                    <>
                                        <button
                                            type="button"
                                            className="btn-hero-secondary"
                                            onClick={handleOpenEditProject}
                                            disabled={submitting}
                                        >
                                            {showEditProject ? "Cancelar edición" : "Editar"}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-hero-danger"
                                            onClick={handleDeleteProject}
                                            disabled={submitting}
                                        >
                                            Eliminar
                                        </button>
                                    </>
                                )}
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={() => {
                                        setShowEditProject(false);
                                        setActionError("");
                                        setShowEpicForm(!showEpicForm);
                                    }}
                                >
                                    {showEpicForm ? "Cancelar" : "+ Nueva Épica"}
                                </button>
                            </div>
                        </div>

                        {showEditProject && (
                            <form className="creation-card-form" onSubmit={handleUpdateProject}>
                                <h3>Editar Proyecto</h3>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label>Ícono</label>
                                        <select
                                            value={editIcon}
                                            onChange={(e) => setEditIcon(e.target.value)}
                                        >
                                            <option value="🚀">🚀 Lanzamiento</option>
                                            <option value="💻">💻 Desarrollo</option>
                                            <option value="📊">📊 Negocios</option>
                                            <option value="🎨">🎨 Diseño</option>
                                            <option value="📱">📱 App Móvil</option>
                                            <option value="📁">📁 General</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label>Nombre del Proyecto</label>
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="form-field">
                                    <label>Descripción</label>
                                    <input
                                        type="text"
                                        value={editDesc}
                                        onChange={(e) => setEditDesc(e.target.value)}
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
                                        onClick={() => setShowEditProject(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}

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
