import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { HiChevronUp, HiChevronDown } from "react-icons/hi";
import { useAuth } from "../auth/AuthProvider";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { supabase } from "../utils/supabase";
import "./styles/styles-Dashboard.css";

export const Dashboard = () => {
    const { user, isLoading } = useAuth();

    const [projects, setProjects] = useState([]);
    const [epics, setEpics] = useState([]);
    const [stories, setStories] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loadingData, setLoadingData] = useState(true);

    // Filtro y estado de contracción del tablero de tareas
    const [filter, setFilter] = useState("all");
    const [isTasksCollapsed, setIsTasksCollapsed] = useState(false);

    const fetchDashboardData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [projectsRes, epicsRes, storiesRes, tasksRes] = await Promise.all([
                supabase.from("projects").select("*").order("created_at", { ascending: false }),
                supabase.from("epics").select("*").order("created_at", { ascending: false }),
                supabase.from("stories").select("*").order("created", { ascending: false }),
                supabase.from("tasks").select("*").order("created", { ascending: false }),
            ]);

            setProjects(projectsRes.data || []);
            setEpics(epicsRes.data || []);
            setStories(storiesRes.data || []);
            setTasks(tasksRes.data || []);
        } catch (err) {
            console.error("Error al cargar datos del panel:", err);
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const handleToggleTask = async (task) => {
        const { error } = await supabase
            .from("tasks")
            .update({ done: !task.done })
            .eq("id", task.id);

        if (!error) {
            setTasks((prev) =>
                prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t))
            );
        }
    };

    const handleDeleteTask = async (taskId) => {
        const { error } = await supabase.from("tasks").delete().eq("id", taskId);
        if (!error) {
            setTasks((prev) => prev.filter((t) => t.id !== taskId));
        }
    };

    if (isLoading) {
        return <LoadingScreen message="Preparando tu panel..." />;
    }

    const displayName = user?.name?.first
        ? `${user.name.first} ${user.name.last || ""}`.trim()
        : user?.username || "Usuario";

    const completedTasksCount = tasks.filter((t) => t.done).length;
    const pendingTasksCount = tasks.length - completedTasksCount;
    const progressPercent =
        tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

    const storiesInProgress = stories.filter(
        (s) => s.status === "En progreso" || s.status === "in_progress"
    ).length;
    const storiesDone = stories.filter(
        (s) => s.status === "Finalizada" || s.status === "done"
    ).length;
    const storiesTodo = stories.length - storiesInProgress - storiesDone;

    const filteredTasks = tasks.filter((task) => {
        if (filter === "done") return task.done;
        if (filter === "pending") return !task.done;
        return true;
    });

    const todayFormatted = new Date().toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });

    return (
        <>
            <NavbarLogged />
            <div className="dashboard-wrapper">
                {/* Banner de bienvenida limpio y responsivo */}
                <section className="dashboard-hero">
                    <div className="dashboard-hero-text">
                        <span className="dashboard-date">{todayFormatted}</span>
                        <h1 className="dashboard-title">¡Hola, {displayName}! 👋</h1>
                        <p className="dashboard-subtitle">
                            Supervisa el avance de tus proyectos, historias de usuario y tareas activas.
                        </p>
                    </div>
                    <div className="dashboard-hero-summary">
                        <div className="hero-stat-pill">
                            <span className="hero-stat-num">{pendingTasksCount}</span>
                            <span className="hero-stat-text">Tareas pendientes</span>
                        </div>
                        <div className="hero-stat-pill">
                            <span className="hero-stat-num">{progressPercent}%</span>
                            <span className="hero-stat-text">Avance global</span>
                        </div>
                    </div>
                </section>

                {/* Tarjetas de métricas clave (KPIs) */}
                <section className="dashboard-kpi-grid">
                    <div className="kpi-card kpi-blue">
                        <span className="kpi-label">Proyectos Activos</span>
                        <strong className="kpi-value">{projects.length}</strong>
                        <span className="kpi-footer">{epics.length} épicas registradas</span>
                    </div>
                    <div className="kpi-card kpi-purple">
                        <span className="kpi-label">Historias en Curso</span>
                        <strong className="kpi-value">{storiesInProgress}</strong>
                        <span className="kpi-footer">
                            {storiesTodo} por hacer · {storiesDone} finalizadas
                        </span>
                    </div>
                    <div className="kpi-card kpi-orange">
                        <span className="kpi-label">Tareas Pendientes</span>
                        <strong className="kpi-value">{pendingTasksCount}</strong>
                        <span className="kpi-footer">Por completar</span>
                    </div>
                    <div className="kpi-card kpi-green">
                        <span className="kpi-label">Tareas Completadas</span>
                        <strong className="kpi-value">
                            {completedTasksCount} / {tasks.length}
                        </strong>
                        <span className="kpi-footer">{progressPercent}% del total completado</span>
                    </div>
                </section>

                {/* Barra de progreso general */}
                <section className="dashboard-progress-card">
                    <div className="progress-header">
                        <span>Nivel de cumplimiento de tareas</span>
                        <strong>{progressPercent}%</strong>
                    </div>
                    <div className="progress-bar-bg">
                        <div
                            className="progress-bar-fill"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </section>

                {/* Contenido principal en 2 columnas */}
                <div className="dashboard-main-grid">
                    {/* Columna izquierda: Tablero de tareas contraíble */}
                    <section className={`dashboard-panel ${isTasksCollapsed ? "panel-collapsed" : ""}`}>
                        <div className="panel-header">
                            <div className="panel-title-group">
                                <h2>Tablero de Tareas</h2>
                                <span className="task-count-badge">
                                    {pendingTasksCount} pendientes · {completedTasksCount} listas
                                </span>
                            </div>
                            <button
                                type="button"
                                className="collapse-toggle-btn"
                                onClick={() => setIsTasksCollapsed((prev) => !prev)}
                                aria-expanded={!isTasksCollapsed}
                            >
                                {isTasksCollapsed ? (
                                    <>
                                        Expandir <HiChevronDown />
                                    </>
                                ) : (
                                    <>
                                        Contraer <HiChevronUp />
                                    </>
                                )}
                            </button>
                        </div>

                        {!isTasksCollapsed && (
                            <div className="collapsible-panel-body">
                                <div className="task-filters-bar">
                                    <div className="task-filters">
                                        <button
                                            type="button"
                                            className={`filter-btn ${filter === "all" ? "active" : ""}`}
                                            onClick={() => setFilter("all")}
                                        >
                                            Todas ({tasks.length})
                                        </button>
                                        <button
                                            type="button"
                                            className={`filter-btn ${filter === "pending" ? "active" : ""}`}
                                            onClick={() => setFilter("pending")}
                                        >
                                            Pendientes ({pendingTasksCount})
                                        </button>
                                        <button
                                            type="button"
                                            className={`filter-btn ${filter === "done" ? "active" : ""}`}
                                            onClick={() => setFilter("done")}
                                        >
                                            Completadas ({completedTasksCount})
                                        </button>
                                    </div>
                                </div>

                                {loadingData ? (
                                    <LoadingScreen inline message="Cargando tablero de tareas..." />
                                ) : filteredTasks.length > 0 ? (
                                    <ul className="dashboard-task-list">
                                        {filteredTasks.map((task) => {
                                            const parentStory = stories.find(
                                                (s) => s.id === task.story_id
                                            );
                                            return (
                                                <li
                                                    key={task.id}
                                                    className={`dashboard-task-item ${task.done ? "is-done" : ""}`}
                                                >
                                                    <label className="task-check-label">
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(task.done)}
                                                            onChange={() => handleToggleTask(task)}
                                                        />
                                                        <div className="task-text-group">
                                                            <span className="task-title">
                                                                {task.name}
                                                            </span>
                                                            {task.description && (
                                                                <span className="task-desc">
                                                                    {task.description}
                                                                </span>
                                                            )}
                                                            {parentStory && (
                                                                <Link
                                                                    to={`/my-stories/${parentStory.id}`}
                                                                    className="task-story-badge"
                                                                >
                                                                    Historia: {parentStory.name}
                                                                </Link>
                                                            )}
                                                        </div>
                                                    </label>
                                                    <button
                                                        type="button"
                                                        className="task-delete-btn"
                                                        onClick={() => handleDeleteTask(task.id)}
                                                        title="Eliminar tarea"
                                                    >
                                                        Eliminar
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <div className="panel-empty">
                                        <p>No hay tareas para este filtro.</p>
                                        <Link to="/my-stories" className="panel-link">
                                            Ir a Mis Historias para gestionar tareas →
                                        </Link>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Columna derecha: Proyectos activos y accesos rápidos */}
                    <div className="dashboard-side-column">
                        <section className="dashboard-panel">
                            <div className="panel-header">
                                <h2>Proyectos Recientes</h2>
                                <Link to="/my-projects" className="panel-link">
                                    Ver todos →
                                </Link>
                            </div>
                            {loadingData ? (
                                <LoadingScreen inline message="Cargando proyectos..." />
                            ) : projects.length > 0 ? (
                                <ul className="dashboard-project-list">
                                    {projects.slice(0, 4).map((proj) => (
                                        <li key={proj.id}>
                                            <Link
                                                to={`/my-projects/${proj.id}`}
                                                className="dashboard-project-item"
                                            >
                                                <span className="project-icon">
                                                    {proj.icon || "📁"}
                                                </span>
                                                <div className="project-item-info">
                                                    <strong>{proj.name}</strong>
                                                    <p>{proj.description}</p>
                                                </div>
                                                <span className="project-arrow">→</span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="panel-empty">
                                    <p>No hay proyectos registrados.</p>
                                    <Link to="/my-projects" className="panel-link">
                                        Crear proyecto en Mis Proyectos →
                                    </Link>
                                </div>
                            )}
                        </section>

                        <section className="dashboard-panel">
                            <h2>Navegación Rápida</h2>
                            <div className="quick-links-grid">
                                <Link to="/my-projects" className="quick-link-card">
                                    <span className="quick-link-icon">📂</span>
                                    <div>
                                        <strong>Mis Proyectos</strong>
                                        <p>Explorar y crear proyectos y épicas</p>
                                    </div>
                                </Link>
                                <Link to="/my-stories" className="quick-link-card">
                                    <span className="quick-link-icon">📝</span>
                                    <div>
                                        <strong>Mis Historias</strong>
                                        <p>Gestionar y crear historias de usuario</p>
                                    </div>
                                </Link>
                                <Link to="/settings" className="quick-link-card">
                                    <span className="quick-link-icon">⚙️</span>
                                    <div>
                                        <strong>Mi Perfil</strong>
                                        <p>Datos de cuenta y cerrar sesión</p>
                                    </div>
                                </Link>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
};
