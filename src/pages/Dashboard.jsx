import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
    HiChevronUp,
    HiChevronDown,
    HiChevronLeft,
    HiChevronRight,
    HiOutlineFolder,
    HiOutlineLightningBolt,
    HiOutlineClock,
    HiOutlineCheckCircle,
    HiOutlinePlus,
    HiOutlineArrowRight,
} from "react-icons/hi";
import { useAuth } from "../auth/useAuth";
import { useRealtimeEvent } from "../realtime/useRealtime";
import { useToast } from "../toast/useToast";
import { apiClient } from "../services/apiClient";
import { getTaskStatusMeta } from "../utils/statusHelpers";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { ConfirmModal } from "../components/ConfirmModal/ConfirmModal";
import "./styles/styles-Dashboard.css";

const DASHBOARD_EVENTS = [
    "PROJECT_CREATED",
    "PROJECT_UPDATED",
    "PROJECT_DELETED",
    "EPIC_CREATED",
    "EPIC_UPDATED",
    "EPIC_DELETED",
    "STORY_CREATED",
    "STORY_UPDATED",
    "STORY_DELETED",
    "TASK_CREATED",
    "TASK_UPDATED",
    "TASK_DELETED",
];

// Arco semicircular SVG inspirado en TailAdmin ("Monthly Target")
const GAUGE_RADIUS = 96;
const GAUGE_ARC_LENGTH = Math.PI * GAUGE_RADIUS;

const TASK_PAGE_SIZE_OPTIONS = [
    { value: 4, label: "4" },
    { value: 8, label: "8" },
    { value: "all", label: "Todas" },
];

export const Dashboard = () => {
    const { user, isLoading, isAuthenticated } = useAuth();
    const { showToast } = useToast();

    const [projects, setProjects] = useState([]);
    const [epics, setEpics] = useState([]);
    const [stories, setStories] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loadingData, setLoadingData] = useState(true);

    const [filter, setFilter] = useState("all");
    const [pageSize, setPageSize] = useState(4);
    const [currentPage, setCurrentPage] = useState(1);
    const [isTasksCollapsed, setIsTasksCollapsed] = useState(false);
    const [taskToDelete, setTaskToDelete] = useState(null);
    const [deletingTask, setDeletingTask] = useState(false);

    const taskBoardRef = useRef(null);

    const fetchDashboardData = useCallback(
        async ({ silent = false } = {}) => {
            if (!isAuthenticated) return;
            if (!silent) setLoadingData(true);
            try {
                const { data } = await apiClient.get("/dashboard");
                setProjects(data?.projects || []);
                setEpics(data?.epics || []);
                setStories(data?.stories || []);
                setTasks(data?.tasks || []);
            } catch (err) {
                console.error("Error al cargar datos del panel:", err);
            } finally {
                if (!silent) setLoadingData(false);
            }
        },
        [isAuthenticated]
    );

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    useRealtimeEvent(DASHBOARD_EVENTS, () => {
        fetchDashboardData({ silent: true });
    });

    const handleToggleTask = async (task) => {
        try {
            const { data: updated } = await apiClient.patch(`/tasks/${task.id}`, {
                done: !task.done,
            });
            setTasks((prev) =>
                prev.map((t) =>
                    t.id === task.id ? { ...t, ...(updated || { done: !task.done }) } : t
                )
            );
        } catch (err) {
            console.error("Error al actualizar tarea:", err);
            showToast(err.message || "No se pudo actualizar la tarea.", "error");
        }
    };

    const handleConfirmDeleteTask = async () => {
        if (!taskToDelete) return;
        setDeletingTask(true);
        try {
            await apiClient.delete(`/tasks/${taskToDelete.id}`);
            setTasks((prev) => prev.filter((t) => t.id !== taskToDelete.id));
            setTaskToDelete(null);
            showToast("Tarea eliminada");
        } catch (err) {
            console.error("Error al eliminar tarea:", err);
            setTaskToDelete(null);
            showToast(err.message || "No se pudo eliminar la tarea.", "error");
        } finally {
            setDeletingTask(false);
        }
    };

    // Estadísticas por proyecto para el gráfico de barras y Proyectos Recientes
    const { projectStatsMap, projectBars } = useMemo(() => {
        if (!projects.length) {
            return { projectStatsMap: new Map(), projectBars: [] };
        }

        const epicToProject = new Map(epics.map((e) => [e.id, e.project_id]));
        const storyToProject = new Map(
            stories.map((s) => [s.id, epicToProject.get(s.epic_id)])
        );

        const statsByProject = new Map(
            projects.map((p) => [p.id, { total: 0, done: 0, percent: 0 }])
        );

        for (const task of tasks) {
            const projId = storyToProject.get(task.story_id);
            if (!projId || !statsByProject.has(projId)) continue;
            const entry = statsByProject.get(projId);
            entry.total += 1;
            if (task.done) entry.done += 1;
        }

        for (const entry of statsByProject.values()) {
            entry.percent =
                entry.total > 0 ? Math.round((entry.done / entry.total) * 100) : 0;
        }

        const bars = projects.slice(0, 6).map((proj) => {
            const st = statsByProject.get(proj.id) || { total: 0, done: 0, percent: 0 };
            const shortLabel =
                proj.name.length > 16 ? `${proj.name.slice(0, 15)}…` : proj.name;
            return {
                id: proj.id,
                name: proj.name,
                shortLabel,
                total: st.total,
                done: st.done,
                percent: st.percent,
            };
        });

        return { projectStatsMap: statsByProject, projectBars: bars };
    }, [projects, epics, stories, tasks]);

    if (isLoading || loadingData) {
        return (
            <div className="dashboard-wrapper">
                <LoadingScreen inline message="Preparando tu panel..." />
            </div>
        );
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

    // Ordena siempre pendientes primero para priorizar trabajo activo en la página 1
    const filteredTasks = tasks
        .filter((task) => {
            if (filter === "done") return task.done;
            if (filter === "pending") return !task.done;
            return true;
        })
        .sort((a, b) => Number(Boolean(a.done)) - Number(Boolean(b.done)));

    const isShowingAll = pageSize === "all";
    const totalTaskPages = isShowingAll
        ? 1
        : Math.max(1, Math.ceil(filteredTasks.length / pageSize));
    const safePage = Math.min(currentPage, totalTaskPages);
    const startIndex = isShowingAll ? 0 : (safePage - 1) * pageSize;
    const visibleTasks = isShowingAll
        ? filteredTasks
        : filteredTasks.slice(startIndex, startIndex + pageSize);
    const rangeStart = filteredTasks.length === 0 ? 0 : startIndex + 1;
    const rangeEnd = isShowingAll
        ? filteredTasks.length
        : Math.min(startIndex + pageSize, filteredTasks.length);

    const handleFilterChange = (nextFilter) => {
        setFilter(nextFilter);
        setCurrentPage(1);
    };

    const handlePageSizeChange = (nextSize) => {
        setPageSize(nextSize);
        setCurrentPage(1);
    };

    const handleFocusTaskFilter = (nextFilter) => {
        setIsTasksCollapsed(false);
        setFilter(nextFilter);
        setCurrentPage(1);
        window.requestAnimationFrame(() => {
            taskBoardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
    };

    const todayFormatted = new Date().toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });

    const gaugeOffset = GAUGE_ARC_LENGTH * (1 - progressPercent / 100);

    return (
        <div className="dashboard-wrapper">
            {/* Encabezado compacto estilo SaaS */}
            <header className="dash-greeting-row">
                <div>
                    <div className="dash-greeting-headline">
                        <h1 className="dash-greeting-title">¡Hola, {displayName}!</h1>
                        <span className="dash-date-label">{todayFormatted}</span>
                    </div>
                    <p className="dash-greeting-sub">
                        Resumen en tiempo real de tus proyectos, historias de usuario y tareas activas.
                    </p>
                </div>
                <div className="dash-greeting-actions">
                    <Link to="/my-stories" className="btn-outline">
                        Ver Historias
                    </Link>
                    <Link to="/my-projects?new=1" className="btn-primary">
                        <HiOutlinePlus /> Nuevo Proyecto
                    </Link>
                </div>
            </header>

            {/* Tira superior compacta de 4 KPIs interactivos */}
            <section className="dash-kpi-grid">
                <Link
                    to="/my-projects"
                    className="ta-kpi-card ta-kpi-interactive"
                    title="Ir a Mis Proyectos"
                >
                    <div className="ta-kpi-top">
                        <span className="ta-kpi-label">Proyectos Activos</span>
                        <div className="ta-kpi-icon-box ta-icon-indigo">
                            <HiOutlineFolder />
                        </div>
                    </div>
                    <div className="ta-kpi-bottom">
                        <strong className="ta-kpi-value">{projects.length}</strong>
                        <span className="ta-pill ta-pill-indigo">
                            {epics.length} épicas
                        </span>
                    </div>
                </Link>

                <Link
                    to="/my-stories?status=progress"
                    className="ta-kpi-card ta-kpi-interactive"
                    title="Ver historias en progreso"
                >
                    <div className="ta-kpi-top">
                        <span className="ta-kpi-label">Historias en Curso</span>
                        <div className="ta-kpi-icon-box ta-icon-neutral">
                            <HiOutlineLightningBolt />
                        </div>
                    </div>
                    <div className="ta-kpi-bottom">
                        <strong className="ta-kpi-value">{storiesInProgress}</strong>
                        <span className="ta-pill ta-pill-neutral">
                            {storiesTodo} por hacer · {storiesDone} listas
                        </span>
                    </div>
                </Link>

                <button
                    type="button"
                    className="ta-kpi-card ta-kpi-interactive"
                    onClick={() => handleFocusTaskFilter("pending")}
                    title="Filtrar tareas pendientes"
                >
                    <div className="ta-kpi-top">
                        <span className="ta-kpi-label">Tareas Pendientes</span>
                        <div className="ta-kpi-icon-box ta-icon-amber">
                            <HiOutlineClock />
                        </div>
                    </div>
                    <div className="ta-kpi-bottom">
                        <strong className="ta-kpi-value">{pendingTasksCount}</strong>
                        <span className="ta-pill ta-pill-amber">Por completar</span>
                    </div>
                </button>

                <button
                    type="button"
                    className="ta-kpi-card ta-kpi-interactive"
                    onClick={() => handleFocusTaskFilter("done")}
                    title="Filtrar tareas completadas"
                >
                    <div className="ta-kpi-top">
                        <span className="ta-kpi-label">Tareas Completadas</span>
                        <div className="ta-kpi-icon-box ta-icon-green">
                            <HiOutlineCheckCircle />
                        </div>
                    </div>
                    <div className="ta-kpi-bottom">
                        <strong className="ta-kpi-value">
                            {completedTasksCount}
                            <span className="ta-kpi-total">/{tasks.length}</span>
                        </strong>
                        <span className="ta-pill ta-pill-green">
                            {progressPercent}% listo
                        </span>
                    </div>
                </button>
            </section>

            {/* Fila analítica equilibrada: Gráfico de Barras (7fr) | Gauge Avance Global (5fr) */}
            <div className="dash-bento-top">
                <section className="ta-card dash-chart-card">
                    <div className="ta-card-header">
                        <div>
                            <h2 className="ta-card-title">Progreso por Proyecto</h2>
                            <p className="ta-card-sub">
                                Porcentaje de tareas completadas en cada proyecto activo
                            </p>
                        </div>
                        <Link to="/my-projects" className="panel-link">
                            Explorar <HiOutlineArrowRight />
                        </Link>
                    </div>

                    {projectBars.length > 0 ? (
                        <div className="ta-bar-chart">
                            <div className="ta-chart-gridlines" aria-hidden="true">
                                <span>100%</span>
                                <span>50%</span>
                                <span>0%</span>
                            </div>
                            <div className="ta-bars-row">
                                {projectBars.map((bar) => (
                                    <Link
                                        key={bar.id}
                                        to={`/my-projects/${bar.id}`}
                                        className="ta-bar-col"
                                        title={`${bar.name}: ${bar.done}/${bar.total} tareas (${bar.percent}%)`}
                                    >
                                        <span className="ta-bar-percent">{bar.percent}%</span>
                                        <div className="ta-bar-track">
                                            <div
                                                className="ta-bar-fill"
                                                style={{ height: `${Math.max(bar.percent, 6)}%` }}
                                            />
                                        </div>
                                        <span className="ta-bar-label">{bar.shortLabel}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="panel-empty">
                            <p>Creá tu primer proyecto para visualizar métricas por proyecto.</p>
                        </div>
                    )}
                </section>

                {/* Derecha: Gauge Semicircular compacto ("Avance Global") */}
                <section className="ta-card dash-gauge-card">
                    <div className="dash-gauge-top">
                        <div className="ta-card-header dash-gauge-header">
                            <div>
                                <h2 className="ta-card-title">Avance Global</h2>
                                <p className="ta-card-sub">
                                    Cumplimiento acumulado de todas tus tareas
                                </p>
                            </div>
                        </div>

                        <div className="ta-gauge-visual">
                            <svg
                                viewBox="0 0 240 142"
                                className="ta-gauge-svg"
                                role="img"
                                aria-label={`Avance global ${progressPercent}%`}
                            >
                                <path
                                    d="M 24 126 A 96 96 0 0 1 216 126"
                                    fill="none"
                                    stroke="var(--surface-subtle)"
                                    strokeWidth="15"
                                    strokeLinecap="round"
                                />
                                <path
                                    d="M 24 126 A 96 96 0 0 1 216 126"
                                    fill="none"
                                    stroke="var(--primary)"
                                    strokeWidth="15"
                                    strokeLinecap="round"
                                    strokeDasharray={GAUGE_ARC_LENGTH}
                                    strokeDashoffset={gaugeOffset}
                                    className="ta-gauge-progress"
                                />
                            </svg>
                            <div className="ta-gauge-center">
                                <strong className="ta-gauge-percent">{progressPercent}%</strong>
                                <span className="ta-pill ta-pill-green">
                                    {completedTasksCount} de {tasks.length} listas
                                </span>
                            </div>
                        </div>

                        <p className="ta-gauge-message">
                            {tasks.length === 0
                                ? "Todavía no tenés tareas registradas. Creá una historia para empezar."
                                : progressPercent === 100
                                  ? "¡Excelente trabajo! Completaste todas las tareas registradas."
                                  : `Tenés ${pendingTasksCount} ${pendingTasksCount === 1 ? "tarea pendiente" : "tareas pendientes"} por completar. ¡Seguí así!`}
                        </p>
                    </div>

                    <div className="ta-gauge-footer">
                        <div className="ta-gauge-stat">
                            <span>Proyectos</span>
                            <strong>{projects.length}</strong>
                        </div>
                        <div className="ta-gauge-divider" />
                        <div className="ta-gauge-stat">
                            <span>Historias</span>
                            <strong>{stories.length}</strong>
                        </div>
                        <div className="ta-gauge-divider" />
                        <div className="ta-gauge-stat">
                            <span>Pendientes</span>
                            <strong>{pendingTasksCount}</strong>
                        </div>
                    </div>
                </section>
            </div>

            {/* Sección Inferior: Tablero de Tareas + Proyectos Recientes */}
            <div className="dashboard-main-grid">
                <section
                    ref={taskBoardRef}
                    className={`ta-card ${isTasksCollapsed ? "panel-collapsed" : ""}`}
                >
                    <div className="panel-header">
                        <div className="panel-title-group">
                            <h2 className="ta-card-title">Tablero de Tareas</h2>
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
                                        onClick={() => handleFilterChange("all")}
                                    >
                                        Todas ({tasks.length})
                                    </button>
                                    <button
                                        type="button"
                                        className={`filter-btn ${filter === "pending" ? "active" : ""}`}
                                        onClick={() => handleFilterChange("pending")}
                                    >
                                        Pendientes ({pendingTasksCount})
                                    </button>
                                    <button
                                        type="button"
                                        className={`filter-btn ${filter === "done" ? "active" : ""}`}
                                        onClick={() => handleFilterChange("done")}
                                    >
                                        Completadas ({completedTasksCount})
                                    </button>
                                </div>

                                {tasks.length > 4 && (
                                    <div className="task-page-size" role="group" aria-label="Cantidad de tareas por página">
                                        <span className="task-page-size-label">Mostrar:</span>
                                        <div className="task-page-size-pills">
                                            {TASK_PAGE_SIZE_OPTIONS.map((opt) => (
                                                <button
                                                    key={String(opt.value)}
                                                    type="button"
                                                    className={`page-size-btn ${pageSize === opt.value ? "active" : ""}`}
                                                    onClick={() => handlePageSizeChange(opt.value)}
                                                    aria-pressed={pageSize === opt.value}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {filteredTasks.length > 0 ? (
                                <>
                                    <ul className="dashboard-task-list">
                                        {visibleTasks.map((task) => {
                                            const parentStory = stories.find(
                                                (s) => s.id === task.story_id
                                            );
                                            const taskStatus = getTaskStatusMeta(task.done);
                                            return (
                                                <li
                                                    key={task.id}
                                                    className={`dashboard-task-item ${taskStatus.className} ${task.done ? "is-done" : ""}`}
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
                                                            <div className="task-badges-row">
                                                                <span className={`status-badge ${taskStatus.className}`}>
                                                                    <span className="status-dot" />
                                                                    {taskStatus.label}
                                                                </span>
                                                                {parentStory && (
                                                                    <Link
                                                                        to={`/my-stories/${parentStory.id}`}
                                                                        className="task-story-badge"
                                                                    >
                                                                        Historia: {parentStory.name}
                                                                    </Link>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </label>
                                                    <button
                                                        type="button"
                                                        className="task-delete-btn"
                                                        onClick={() => setTaskToDelete(task)}
                                                        title="Eliminar tarea"
                                                    >
                                                        Eliminar
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    {!isShowingAll && totalTaskPages > 1 && (
                                        <div className="task-pagination" aria-label="Paginación de tareas">
                                            <span className="task-pagination-info">
                                                Mostrando {rangeStart}–{rangeEnd} de {filteredTasks.length}
                                            </span>
                                            <div className="task-pagination-controls">
                                                <button
                                                    type="button"
                                                    className="pagination-btn"
                                                    disabled={safePage <= 1}
                                                    onClick={() => setCurrentPage(safePage - 1)}
                                                >
                                                    <HiChevronLeft aria-hidden="true" />
                                                    <span>Anterior</span>
                                                </button>
                                                <span className="pagination-indicator">
                                                    {safePage} / {totalTaskPages}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="pagination-btn"
                                                    disabled={safePage >= totalTaskPages}
                                                    onClick={() => setCurrentPage(safePage + 1)}
                                                >
                                                    <span>Siguiente</span>
                                                    <HiChevronRight aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </>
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

                <div className="dashboard-side-column">
                    <section className="ta-card">
                        <div className="ta-card-header">
                            <h2 className="ta-card-title">Proyectos Recientes</h2>
                            <Link to="/my-projects" className="panel-link">
                                Ver todos <HiOutlineArrowRight />
                            </Link>
                        </div>
                        {projects.length > 0 ? (
                            <ul className="dashboard-project-list">
                                {projects.slice(0, 4).map((proj) => {
                                    const projStats = projectStatsMap.get(proj.id) || {
                                        total: 0,
                                        done: 0,
                                        percent: 0,
                                    };
                                    return (
                                        <li key={proj.id}>
                                            <Link
                                                to={`/my-projects/${proj.id}`}
                                                className="dashboard-project-item"
                                            >
                                                <span className="project-icon">
                                                    {proj.icon || "📁"}
                                                </span>
                                                <div className="project-item-info">
                                                    <div className="project-item-top">
                                                        <strong>{proj.name}</strong>
                                                        <span className="project-progress-pill">
                                                            {projStats.total > 0
                                                                ? `${projStats.percent}%`
                                                                : "0%"}
                                                        </span>
                                                    </div>
                                                    <p>{proj.description}</p>
                                                    <div className="project-mini-progress">
                                                        <div className="project-mini-track">
                                                            <div
                                                                className="project-mini-fill"
                                                                style={{
                                                                    width: `${projStats.percent}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="project-mini-count">
                                                            {projStats.total > 0
                                                                ? `${projStats.done}/${projStats.total} tareas`
                                                                : "Sin tareas"}
                                                        </span>
                                                    </div>
                                                </div>
                                                <span className="project-arrow">→</span>
                                            </Link>
                                        </li>
                                    );
                                })}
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

                    <section className="ta-card">
                        <div className="ta-card-header">
                            <h2 className="ta-card-title">Accesos Rápidos</h2>
                        </div>
                        <div className="quick-links-grid">
                            <Link to="/my-projects" className="quick-link-card">
                                <span className="quick-link-icon">📂</span>
                                <div>
                                    <strong>Mis Proyectos</strong>
                                    <p>Explorar y administrar proyectos y épicas</p>
                                </div>
                            </Link>
                            <Link to="/my-stories" className="quick-link-card">
                                <span className="quick-link-icon">📝</span>
                                <div>
                                    <strong>Mis Historias</strong>
                                    <p>Gestionar estados, puntos y tareas</p>
                                </div>
                            </Link>
                            <Link to="/settings" className="quick-link-card">
                                <span className="quick-link-icon">⚙️</span>
                                <div>
                                    <strong>Perfil y Apariencia</strong>
                                    <p>Datos de cuenta y tema claro/oscuro</p>
                                </div>
                            </Link>
                        </div>
                    </section>
                </div>
            </div>

            <ConfirmModal
                isOpen={Boolean(taskToDelete)}
                title="Eliminar tarea"
                message={
                    taskToDelete?.name
                        ? `¿Seguro que querés eliminar la tarea "${taskToDelete.name}"?`
                        : "¿Seguro que querés eliminar esta tarea?"
                }
                confirmLabel="Sí, eliminar"
                variant="danger"
                loading={deletingTask}
                onConfirm={handleConfirmDeleteTask}
                onCancel={() => setTaskToDelete(null)}
            />
        </div>
    );
};
