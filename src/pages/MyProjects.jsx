import { useState } from "react";
import ProjectCard from "../components/ProyectCard/ProyectCard";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import "./styles/styles-MyProjects.css";
import { useFetchProjects } from "../hooks/hookMyProjects";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { apiClient } from "../services/apiClient";

const PROJECT_EVENTS = ["PROJECT_CREATED", "PROJECT_UPDATED", "PROJECT_DELETED"];

export const MyProjects = () => {
    const { data: projects, loading: loadingProjects, refetch } = useFetchProjects();

    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [icon, setIcon] = useState("🚀");
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    useRealtimeEvent(PROJECT_EVENTS, () => {
        refetch({ silent: true });
    });

    const handleCreateProject = async (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setSubmitting(true);
        setFormError("");

        try {
            await apiClient.post("/projects", {
                name: name.trim(),
                description: description.trim() || "Sin descripción",
                icon: icon || "📁",
            });

            setName("");
            setDescription("");
            setShowForm(false);
            refetch({ silent: true });
        } catch (err) {
            setFormError(err.message || "No se pudo crear el proyecto.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleLoadSample = async () => {
        setSubmitting(true);
        setFormError("");
        try {
            await apiClient.post("/projects/sample");
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al cargar el proyecto de ejemplo:", err);
            setFormError(err.message || "No se pudo crear el proyecto de ejemplo.");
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
                        <h1 className="page-title">Mis Proyectos</h1>
                        <p className="page-subtitle">
                            Selecciona un proyecto para gestionar sus épicas, historias y tareas.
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
                        {showForm ? "Cancelar" : "+ Nuevo Proyecto"}
                    </button>
                </div>

                {formError && <div className="form-error-banner">{formError}</div>}

                {showForm && (
                    <form className="creation-card-form" onSubmit={handleCreateProject}>
                        <h3>Crear Nuevo Proyecto</h3>
                        <div className="form-row-grid">
                            <div className="form-field">
                                <label>Ícono</label>
                                <select value={icon} onChange={(e) => setIcon(e.target.value)}>
                                    <option value="🚀">🚀 Lanzamiento</option>
                                    <option value="💻">💻 Desarrollo</option>
                                    <option value="📊">📊 Negocios</option>
                                    <option value="🎨">🎨 Diseño</option>
                                    <option value="📱">📱 App Móvil</option>
                                </select>
                            </div>
                            <div className="form-field">
                                <label>Nombre del Proyecto</label>
                                <input
                                    type="text"
                                    placeholder="Ej. Sistema de Inventario"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-field">
                            <label>Descripción</label>
                            <input
                                type="text"
                                placeholder="Describe de qué trata este proyecto..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-actions-row">
                            <button type="submit" className="btn-primary" disabled={submitting}>
                                {submitting ? "Guardando..." : "Guardar Proyecto"}
                            </button>
                            <button
                                type="button"
                                className="btn-outline"
                                onClick={() => setShowForm(false)}
                            >
                                Cancelar
                            </button>
                        </div>
                    </form>
                )}

                {loadingProjects ? (
                    <LoadingScreen inline message="Cargando tus proyectos..." />
                ) : projects && projects.length > 0 ? (
                    <div className="projects-grid">
                        {projects.map((project) => (
                            <ProjectCard key={project._id} project={project} />
                        ))}
                    </div>
                ) : (
                    <div className="empty-state-card">
                        <p>No hay proyectos registrados todavía.</p>
                        <div className="form-actions-row" style={{ justifyContent: "center" }}>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => setShowForm(true)}
                            >
                                Crear mi primer proyecto
                            </button>
                            <button
                                type="button"
                                className="btn-outline"
                                onClick={handleLoadSample}
                                disabled={submitting}
                            >
                                {submitting ? "Cargando..." : "Cargar proyecto de ejemplo"}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};
