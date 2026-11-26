import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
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

    // Panel activo de creación rápida en el Home: null | 'project' | 'story' | 'task'
    const [activeForm, setActiveForm] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [feedbackMsg, setFeedbackMsg] = useState("");

    // Campos Nuevo Proyecto
    const [projName, setProjName] = useState("");
    const [projDesc, setProjDesc] = useState("");
    const [projIcon, setProjIcon] = useState("🚀");

    // Campos Nueva Historia
    const [storyName, setStoryName] = useState("");
    const [storyDesc, setStoryDesc] = useState("");
    const [storyEpicId, setStoryEpicId] = useState("");
    const [storyStatus, setStoryStatus] = useState("Por hacer");
    const [storyPoints, setStoryPoints] = useState(3);

    // Campos Nueva Tarea y filtro
    const [filter, setFilter] = useState("all");
    const [newTaskName, setNewTaskName] = useState("");
    const [newTaskDesc, setNewTaskDesc] = useState("");
    const [selectedStoryId, setSelectedStoryId] = useState("");

    const fetchDashboardData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [projectsRes, epicsRes, storiesRes, tasksRes] = await Promise.all([
                supabase.from("projects").select("*").order("created_at", { ascending: false }),
                supabase.from("epics").select("*").order("created_at", { ascending: false }),
                supabase.from("stories").select("*").order("created", { ascending: false }),
                supabase.from("tasks").select("*").order("created", { ascending: false }),
            ]);

            const loadedProjects = projectsRes.data || [];
            const loadedEpics = epicsRes.data || [];
            const loadedStories = storiesRes.data || [];
            const loadedTasks = tasksRes.data || [];

            setProjects(loadedProjects);
            setEpics(loadedEpics);
            setStories(loadedStories);
            setTasks(loadedTasks);

            if (loadedEpics.length > 0) {
                setStoryEpicId((prev) => prev || loadedEpics[0].id);
            }
            if (loadedStories.length > 0) {
                setSelectedStoryId((prev) => prev || loadedStories[0].id);
            }
        } catch (err) {
            console.error("Error al cargar datos del panel:", err);
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const showFeedback = (msg) => {
        setFeedbackMsg(msg);
        setTimeout(() => setFeedbackMsg(""), 3500);
    };

    const handleCreateProject = async (e) => {
        e.preventDefault();
        if (!projName.trim()) return;
        setSubmitting(true);

        const { data: createdProj, error } = await supabase
            .from("projects")
            .insert([
                {
                    name: projName.trim(),
                    description: projDesc.trim() || "Proyecto sin descripción",
                    icon: projIcon || "📁",
                    owner: user?._id || null,
                    members: user?._id ? [String(user._id)] : [],
                },
            ])
            .select()
            .single();

        if (!error && createdProj) {
            // Crear una épica inicial automáticamente para facilitar la carga de historias
            await supabase.from("epics").insert([
                {
                    project_id: createdProj.id,
                    name: "Épica General",
                    description: `Épica principal de ${createdProj.name}`,
                    icon: "📌",
                },
            ]);
            setProjName("");
            setProjDesc("");
            setActiveForm(null);
            showFeedback("Proyecto creado correctamente.");
            await fetchDashboardData();
        }
        setSubmitting(false);
    };

    const handleCreateStory = async (e) => {
        e.preventDefault();
        if (!storyName.trim() || !storyEpicId) return;
        setSubmitting(true);

        const { error } = await supabase.from("stories").insert([
            {
                epic_id: storyEpicId,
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
            setActiveForm(null);
            showFeedback("Historia creada correctamente.");
            await fetchDashboardData();
        }
        setSubmitting(false);
    };

    const handleCreateQuickTask = async (e) => {
        e.preventDefault();
        if (!newTaskName.trim() || !selectedStoryId) return;

        setSubmitting(true);
        const { error } = await supabase.from("tasks").insert([
            {
                story_id: selectedStoryId,
                name: newTaskName.trim(),
                description: newTaskDesc.trim() || "Sin descripción",
                done: false,
            },
        ]);

        if (!error) {
            setNewTaskName("");
            setNewTaskDesc("");
            if (activeForm === "task") setActiveForm(null);
            showFeedback("Tarea agregada correctamente.");
            await fetchDashboardData();
        }
        setSubmitting(false);
    };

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
        return <LoadingScreen />;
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
                {/* Banner de bienvenida y acciones rápidas */}
                <section className="dashboard-hero">
                    <div className="dashboard-hero-text">
                        <span className="dashboard-date">{todayFormatted}</span>
                        <h1 className="dashboard-title">¡Hola, {displayName}! 👋</h1>
                        <p className="dashboard-subtitle">
                            Organiza tus proyectos, historias de usuario y tareas desde tu panel principal.
                        </p>
                    </div>
                    <div className="dashboard-hero-actions">
                        <button
                            type="button"
                            className={`hero-action-btn ${activeForm === "project" ? "active" : ""}`}
                            onClick={() => setActiveForm(activeForm === "project" ? null : "project")}
                        >
                            + Nuevo Proyecto
                        </button>
                        <button
                            type="button"
                            className={`hero-action-btn ${activeForm === "story" ? "active" : ""}`}
                            onClick={() => setActiveForm(activeForm === "story" ? null : "story")}
                        >
                            + Nueva Historia
                        </button>
                        <button
                            type="button"
                            className={`hero-action-btn ${activeForm === "task" ? "active" : ""}`}
                            onClick={() => setActiveForm(activeForm === "task" ? null : "task")}
                        >
                            + Nueva Tarea
                        </button>
                    </div>
                </section>

                {feedbackMsg && <div className="dashboard-toast">{feedbackMsg}</div>}

                {/* Formularios desplegables de creación rápida */}
                {activeForm === "project" && (
                    <section className="dashboard-quick-modal">
                        <div className="quick-modal-header">
                            <h3>Crear Nuevo Proyecto</h3>
                            <button type="button" className="close-modal-btn" onClick={() => setActiveForm(null)}>✕</button>
                        </div>
                        <form className="modal-form-grid" onSubmit={handleCreateProject}>
                            <div className="form-group">
                                <label>Ícono</label>
                                <select
                                    className="quick-input"
                                    value={projIcon}
                                    onChange={(e) => setProjIcon(e.target.value)}
                                >
                                    <option value="🚀">🚀 Lanzamiento</option>
                                    <option value="💻">💻 Desarrollo</option>
                                    <option value="📊">📊 Negocios</option>
                                    <option value="🎨">🎨 Diseño</option>
                                    <option value="📱">📱 App Móvil</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Nombre del Proyecto</label>
                                <input
                                    type="text"
                                    className="quick-input"
                                    placeholder="Ej. Portal de Clientes"
                                    value={projName}
                                    onChange={(e) => setProjName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group form-group-full">
                                <label>Descripción</label>
                                <input
                                    type="text"
                                    className="quick-input"
                                    placeholder="Describe el objetivo principal del proyecto..."
                                    value={projDesc}
                                    onChange={(e) => setProjDesc(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="modal-form-actions">
                                <button type="submit" className="quick-add-btn" disabled={submitting}>
                                    {submitting ? "Creando..." : "Guardar Proyecto"}
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => setActiveForm(null)}>
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {activeForm === "story" && (
                    <section className="dashboard-quick-modal">
                        <div className="quick-modal-header">
                            <h3>Crear Nueva Historia de Usuario</h3>
                            <button type="button" className="close-modal-btn" onClick={() => setActiveForm(null)}>✕</button>
                        </div>
                        {epics.length === 0 ? (
                            <p className="panel-empty">Primero crea un proyecto para poder asignarle historias.</p>
                        ) : (
                            <form className="modal-form-grid" onSubmit={handleCreateStory}>
                                <div className="form-group">
                                    <label>Épica asociada</label>
                                    <select
                                        className="quick-input"
                                        value={storyEpicId}
                                        onChange={(e) => setStoryEpicId(e.target.value)}
                                        required
                                    >
                                        {epics.map((ep) => (
                                            <option key={ep.id} value={ep.id}>
                                                {ep.icon || "📌"} {ep.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Título de la Historia</label>
                                    <input
                                        type="text"
                                        className="quick-input"
                                        placeholder="Ej. Autenticación de usuarios"
                                        value={storyName}
                                        onChange={(e) => setStoryName(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Estado</label>
                                    <select
                                        className="quick-input"
                                        value={storyStatus}
                                        onChange={(e) => setStoryStatus(e.target.value)}
                                    >
                                        <option value="Por hacer">Por hacer</option>
                                        <option value="En progreso">En progreso</option>
                                        <option value="Finalizada">Finalizada</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Puntos de Esfuerzo</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="21"
                                        className="quick-input"
                                        value={storyPoints}
                                        onChange={(e) => setStoryPoints(e.target.value)}
                                    />
                                </div>
                                <div className="form-group form-group-full">
                                    <label>Descripción</label>
                                    <input
                                        type="text"
                                        className="quick-input"
                                        placeholder="Como usuario quiero..."
                                        value={storyDesc}
                                        onChange={(e) => setStoryDesc(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="modal-form-actions">
                                    <button type="submit" className="quick-add-btn" disabled={submitting}>
                                        {submitting ? "Guardando..." : "Guardar Historia"}
                                    </button>
                                    <button type="button" className="btn-secondary" onClick={() => setActiveForm(null)}>
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}
                    </section>
                )}

                {activeForm === "task" && (
                    <section className="dashboard-quick-modal">
                        <div className="quick-modal-header">
                            <h3>Crear Nueva Tarea</h3>
                            <button type="button" className="close-modal-btn" onClick={() => setActiveForm(null)}>✕</button>
                        </div>
                        {stories.length === 0 ? (
                            <p className="panel-empty">Primero crea una historia para agregar tareas.</p>
                        ) : (
                            <form className="modal-form-grid" onSubmit={handleCreateQuickTask}>
                                <div className="form-group">
                                    <label>Historia asociada</label>
                                    <select
                                        className="quick-input"
                                        value={selectedStoryId}
                                        onChange={(e) => setSelectedStoryId(e.target.value)}
                                        required
                                    >
                                        {stories.map((st) => (
                                            <option key={st.id} value={st.id}>
                                                {st.icon || "📝"} {st.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Nombre de la Tarea</label>
                                    <input
                                        type="text"
                                        className="quick-input"
                                        placeholder="Ej. Validar formulario de contacto"
                                        value={newTaskName}
                                        onChange={(e) => setNewTaskName(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="form-group form-group-full">
                                    <label>Descripción</label>
                                    <input
                                        type="text"
                                        className="quick-input"
                                        placeholder="Detalles de lo que se debe realizar..."
                                        value={newTaskDesc}
                                        onChange={(e) => setNewTaskDesc(e.target.value)}
                                    />
                                </div>
                                <div className="modal-form-actions">
                                    <button type="submit" className="quick-add-btn" disabled={submitting}>
                                        {submitting ? "Guardando..." : "Guardar Tarea"}
                                    </button>
                                    <button type="button" className="btn-secondary" onClick={() => setActiveForm(null)}>
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        )}
                    </section>
                )}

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
                        <span className="kpi-footer">Requieren tu atención</span>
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
                    {/* Columna izquierda: Gestión rápida de tareas */}
                    <section className="dashboard-panel">
                        <div className="panel-header">
                            <h2>Tablero de Tareas</h2>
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

                        {/* Formulario rápido para agregar tarea */}
                        <form className="quick-task-form" onSubmit={handleCreateQuickTask}>
                            {stories.length > 0 && (
                                <select
                                    className="quick-select"
                                    value={selectedStoryId}
                                    onChange={(e) => setSelectedStoryId(e.target.value)}
                                    title="Historia asociada"
                                >
                                    {stories.map((st) => (
                                        <option key={st.id} value={st.id}>
                                            {st.name}
                                        </option>
                                    ))}
                                </select>
                            )}
                            <input
                                type="text"
                                className="quick-input"
                                placeholder="Escribe una nueva tarea..."
                                value={newTaskName}
                                onChange={(e) => setNewTaskName(e.target.value)}
                                required
                            />
                            <input
                                type="text"
                                className="quick-input"
                                placeholder="Descripción breve..."
                                value={newTaskDesc}
                                onChange={(e) => setNewTaskDesc(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="quick-add-btn"
                                disabled={submitting || !selectedStoryId}
                            >
                                {submitting ? "Guardando..." : "+ Agregar"}
                            </button>
                        </form>

                        {/* Lista de tareas */}
                        {loadingData ? (
                            <p className="panel-empty">Cargando tareas...</p>
                        ) : filteredTasks.length > 0 ? (
                            <ul className="dashboard-task-list">
                                {filteredTasks.map((task) => {
                                    const parentStory = stories.find((s) => s.id === task.story_id);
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
                                                    <span className="task-title">{task.name}</span>
                                                    {task.description && (
                                                        <span className="task-desc">{task.description}</span>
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
                            <p className="panel-empty">No hay tareas para este filtro.</p>
                        )}
                    </section>

                    {/* Columna derecha: Proyectos activos y accesos rápidos */}
                    <div className="dashboard-side-column">
                        <section className="dashboard-panel">
                            <div className="panel-header">
                                <h2>Proyectos Recientes</h2>
                                <Link to="/my-projects" className="panel-link">Ver todos →</Link>
                            </div>
                            {loadingData ? (
                                <p className="panel-empty">Cargando proyectos...</p>
                            ) : projects.length > 0 ? (
                                <ul className="dashboard-project-list">
                                    {projects.slice(0, 4).map((proj) => (
                                        <li key={proj.id}>
                                            <Link
                                                to={`/my-projects/${proj.id}`}
                                                className="dashboard-project-item"
                                            >
                                                <span className="project-icon">{proj.icon || "📁"}</span>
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
                                <p className="panel-empty">No hay proyectos registrados.</p>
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
                                        <p>Gestionar historias de usuario</p>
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
