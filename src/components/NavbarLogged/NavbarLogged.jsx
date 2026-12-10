import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { HiMenu, HiOutlineX, HiArrowLeft } from "react-icons/hi";
import { useAuth } from "../../auth/useAuth";
import { useRealtime } from "../../realtime/useRealtime";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import "../Navbar/styles.css";

function NavbarLogged() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { status: realtimeStatus } = useRealtime();

    const toggleSidebar = () => {
        setIsSidebarOpen((prev) => !prev);
    };

    const closeSidebar = () => {
        setIsSidebarOpen(false);
    };

    const isNotHomePage = location.pathname !== "/home";

    const isActive = (path) =>
        location.pathname === path || location.pathname.startsWith(`${path}/`);

    const userInitial = (
        user?.name?.first?.[0] ||
        user?.username?.[0] ||
        "U"
    ).toUpperCase();

    const displayName = user?.name?.first
        ? user.name.first
        : user?.username || "Mi Cuenta";

    return (
        <>
            <header className="top-navbar">
                <div className="top-navbar-inner">
                    {/* Izquierda: botón menú, botón atrás y logo */}
                    <div className="top-navbar-left">
                        <button
                            type="button"
                            className="navbar-icon-btn"
                            onClick={toggleSidebar}
                            aria-label="Abrir menú de navegación"
                            title="Menú"
                        >
                            <HiMenu />
                        </button>

                        {isNotHomePage && (
                            <button
                                type="button"
                                className="navbar-icon-btn navbar-back-btn"
                                onClick={() => navigate(-1)}
                                aria-label="Volver atrás"
                                title="Volver atrás"
                            >
                                <HiArrowLeft />
                            </button>
                        )}

                        <Link to="/home" className="navbar-brand">
                            <span className="brand-dot" />
                            TASK TRACKER
                        </Link>
                    </div>

                    {/* Centro: enlaces de navegación visibles en escritorio */}
                    <nav className="desktop-nav-links">
                        <Link
                            to="/home"
                            className={`desktop-nav-link ${location.pathname === "/home" ? "active" : ""}`}
                        >
                            Panel Principal
                        </Link>
                        <Link
                            to="/my-projects"
                            className={`desktop-nav-link ${isActive("/my-projects") ? "active" : ""}`}
                        >
                            Mis Proyectos
                        </Link>
                        <Link
                            to="/my-stories"
                            className={`desktop-nav-link ${isActive("/my-stories") ? "active" : ""}`}
                        >
                            Mis Historias
                        </Link>
                    </nav>

                    {/* Derecha: estado en tiempo real, selector de tema y acceso directo al perfil */}
                    <div className="top-navbar-right">
                        {realtimeStatus !== "disconnected" && (
                            <span
                                className={`realtime-status-pill ${realtimeStatus === "connected" ? "is-live" : "is-reconnecting"}`}
                                title={
                                    realtimeStatus === "connected"
                                        ? "Sincronización en tiempo real conectada (WebSocket)"
                                        : "Reconectando canal en tiempo real..."
                                }
                            >
                                <span className="realtime-dot" />
                                <span className="realtime-label">
                                    {realtimeStatus === "connected" ? "En vivo" : "Reconectando"}
                                </span>
                            </span>
                        )}
                        <ThemeToggle />
                        <Link
                            to="/settings"
                            className={`navbar-user-pill ${isActive("/settings") ? "active" : ""}`}
                            title="Configuración y Perfil"
                        >
                            <span className="navbar-avatar">{userInitial}</span>
                            <span className="navbar-username">{displayName}</span>
                        </Link>
                    </div>
                </div>
            </header>

            {/* Fondo oscuro al abrir menú lateral */}
            {isSidebarOpen && (
                <div className="sidebar-backdrop" onClick={closeSidebar} />
            )}

            {/* Menú lateral desplegable */}
            <aside className={`sidebar-drawer ${isSidebarOpen ? "open" : ""}`}>
                <div className="sidebar-header">
                    <Link to="/home" className="navbar-brand" onClick={closeSidebar}>
                        <span className="brand-dot" />
                        TASK TRACKER
                    </Link>
                    <button
                        type="button"
                        className="navbar-icon-btn"
                        onClick={closeSidebar}
                        aria-label="Cerrar menú"
                    >
                        <HiOutlineX />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    <ul className="sidebar-menu-list">
                        <li>
                            <Link
                                to="/home"
                                onClick={closeSidebar}
                                className={`sidebar-link ${location.pathname === "/home" ? "active" : ""}`}
                            >
                                📊 Panel Principal
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/my-projects"
                                onClick={closeSidebar}
                                className={`sidebar-link ${isActive("/my-projects") ? "active" : ""}`}
                            >
                                📂 Mis Proyectos
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/my-stories"
                                onClick={closeSidebar}
                                className={`sidebar-link ${isActive("/my-stories") ? "active" : ""}`}
                            >
                                📝 Mis Historias
                            </Link>
                        </li>
                    </ul>

                    <div className="sidebar-footer">
                        <Link
                            to="/settings"
                            onClick={closeSidebar}
                            className={`sidebar-link ${isActive("/settings") ? "active" : ""}`}
                        >
                            ⚙️ Mi Perfil y Configuración
                        </Link>
                    </div>
                </nav>
            </aside>
        </>
    );
}

export default NavbarLogged;
