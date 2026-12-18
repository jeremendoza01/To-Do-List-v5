import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiOutlineSearch, HiOutlineX } from "react-icons/hi";
import ProjectCard from "../components/ProyectCard/ProyectCard";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import "./styles/styles-MyProjects.css";
import { useFetchProjects } from "../hooks/hookMyProjects";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { useToast } from "../toast/useToast";
import { apiClient } from "../services/apiClient";

const PROJECT_EVENTS = ["PROJECT_CREATED", "PROJECT_UPDATED", "PROJECT_DELETED"];

export const MyProjects = () => {
    const { data: projects, loading: loadingProjects, refetch } = useFetchProjects();
    const { showToast } = useToast();
    const [searchParams, setSearchParams] = useSearchParams();

    const [showForm, setShowForm] = useState(() => searchParams.get("new") === "1");
    const [searchQuery, setSearchQuery] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [icon, setIcon] = useState("🚀");
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    useEffect(() => {
        if (searchParams.get("new") === "1") {
            setShowForm(true);
            setSearchParams({}, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const filteredProjects = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return projects || [];
        return (projects || []).filter(
            (project) =>
                String(project.name || "").toLowerCase().includes(query) ||
                String(project.description || "").toLowerCase().includes(query)
        );
    }, [projects, searchQuery]);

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
            showToast("Proyecto creado correctamente");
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
            showToast("Proyecto de ejemplo cargado");
            refetch({ silent: true });
        } catch (err) {
            console.error("Error al cargar el proyecto de ejemplo:", err);
            setFormError(err.message || "No se pudo crear el proyecto de ejemplo.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="page-container">
                <div className="page-header-card">
                    <div>
                        <h1 className="page-title">Mis Proyectos</h1>
                        <p className="page-subtitle">
                            Seleccioná un proyecto para gestionar sus épicas, historias y tareas.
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
                                <label htmlFor="project-icon">Ícono</label>
                                <select
                                    id="project-icon"
                                    value={icon}
                                    onChange={(e) => setIcon(e.target.value)}
                                >
                                    <option value="🚀">🚀 Lanzamiento</option>
                                    <option value="💻">💻 Desarrollo</option>
                                    <option value="📊">📊 Negocios</option>
                                    <option value="🎨">🎨 Diseño</option>
                                    <option value="📱">📱 App Móvil</option>
                                </select>
                            </div>
                            <div className="form-field">
                                <label htmlFor="project-name">Nombre del Proyecto</label>
                                <input
                                    id="project-name"
                                    type="text"
                                    placeholder="Ej. Sistema de Inventario"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-field">
                            <label htmlFor="project-desc">Descripción</label>
                            <input
                                id="project-desc"
                                type="text"
                                placeholder="Describí de qué trata este proyecto..."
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
                    <>
                        <div className="list-toolbar">
                            <div className="search-input-box">
                                <span className="search-input-icon" aria-hidden="true">
                                    <HiOutlineSearch />
                                </span>
                                <input
                                    id="projects-search"
                                    type="search"
                                    className="search-input"
                                    aria-label="Buscar proyectos"
                                    placeholder="Buscar proyectos por nombre o descripción..."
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

                        {filteredProjects.length > 0 ? (
                            <div className="projects-grid">
                                {filteredProjects.map((project) => (
                                    <ProjectCard key={project._id} project={project} />
                                ))}
                            </div>
                        ) : (
                            <div className="empty-search-state">
                                <p>
                                    No se encontraron proyectos que coincidan con «{searchQuery}».
                                </p>
                                <button
                                    type="button"
                                    className="btn-outline"
                                    onClick={() => setSearchQuery("")}
                                >
                                    Limpiar búsqueda
                                </button>
                            </div>
                        )}
                    </>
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
    );
};
