import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    HiOutlineViewGrid,
    HiOutlineFolder,
    HiOutlineDocumentText,
    HiOutlineUserCircle,
    HiOutlineLogout,
    HiOutlineMenuAlt2,
    HiOutlineX,
    HiArrowLeft,
} from "react-icons/hi";
import { useAuth } from "../../auth/useAuth";
import { useRealtime } from "../../realtime/useRealtime";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import { ConfirmModal } from "../ConfirmModal/ConfirmModal";
import "./AppShell.css";

const resolvePageHeading = (pathname) => {
    if (pathname === "/home") return "Panel Principal";
    if (pathname === "/my-projects") return "Mis Proyectos";
    if (/^\/my-projects\/[^/]+\/[^/]+\/[^/]+/.test(pathname)) return "Detalle de Historia";
    if (/^\/my-projects\/[^/]+\/[^/]+/.test(pathname)) return "Detalle de Épica";
    if (/^\/my-projects\/[^/]+/.test(pathname)) return "Detalle de Proyecto";
    if (pathname === "/my-stories") return "Historias de Usuario";
    if (/^\/my-stories\/[^/]+/.test(pathname)) return "Detalle de Historia";
    if (pathname === "/settings") return "Perfil y Configuración";
    return "Task Tracker";
};

function AppShell({ children }) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { status: realtimeStatus } = useRealtime();

    const isActive = (path) =>
        location.pathname === path || location.pathname.startsWith(`${path}/`);

    const isNotHomePage = location.pathname !== "/home";
    const pageHeading = resolvePageHeading(location.pathname);

    const userInitial = (
        user?.name?.first?.[0] ||
        user?.username?.[0] ||
        "U"
    ).toUpperCase();

    const displayName = user?.name?.first
        ? `${user.name.first} ${user.name.last || ""}`.trim()
        : user?.username || "Mi Cuenta";

    const shortName = user?.name?.first || user?.username || "Mi Cuenta";

    const handleToggleMenu = () => {
        if (window.innerWidth <= 1024) {
            setIsMobileOpen((prev) => !prev);
        } else {
            setIsCollapsed((prev) => !prev);
        }
    };

    const closeMobile = () => setIsMobileOpen(false);

    const handleLogout = () => {
        setShowLogoutConfirm(true);
    };

    const handleConfirmLogout = () => {
        setShowLogoutConfirm(false);
        closeMobile();
        logout();
    };

    return (
        <div className={`app-shell ${isCollapsed ? "sidebar-collapsed" : ""}`}>
            {isMobileOpen && (
                <div className="shell-backdrop" onClick={closeMobile} />
            )}

            {/* Barra lateral fija estilo TailAdmin */}
            <aside className={`shell-sidebar ${isMobileOpen ? "mobile-open" : ""}`}>
                <div className="shell-sidebar-brand">
                    <Link to="/home" className="shell-logo-link" onClick={closeMobile}>
                        <span className="shell-logo-mark" aria-hidden="true">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                <rect x="4" y="10" width="3.5" height="10" rx="1.75" fill="#ffffff" />
                                <rect x="10.25" y="4" width="3.5" height="16" rx="1.75" fill="#ffffff" />
                                <rect x="16.5" y="7.5" width="3.5" height="12.5" rx="1.75" fill="#ffffff" fillOpacity="0.82" />
                            </svg>
                        </span>
                        <span className="shell-logo-text">Task Tracker</span>
                    </Link>
                    <button
                        type="button"
                        className="shell-mobile-close"
                        onClick={closeMobile}
                        aria-label="Cerrar menú"
                    >
                        <HiOutlineX />
                    </button>
                </div>

                <nav className="shell-nav">
                    <div className="shell-nav-section">
                        <span className="shell-nav-heading">MENÚ</span>
                        <ul className="shell-nav-list">
                            <li>
                                <Link
                                    to="/home"
                                    onClick={closeMobile}
                                    className={`shell-nav-item ${location.pathname === "/home" ? "active" : ""}`}
                                    title="Panel Principal"
                                >
                                    <HiOutlineViewGrid className="shell-nav-icon" />
                                    <span className="shell-nav-label">Panel Principal</span>
                                </Link>
                            </li>
                            <li>
                                <Link
                                    to="/my-projects"
                                    onClick={closeMobile}
                                    className={`shell-nav-item ${isActive("/my-projects") ? "active" : ""}`}
                                    title="Mis Proyectos"
                                >
                                    <HiOutlineFolder className="shell-nav-icon" />
                                    <span className="shell-nav-label">Mis Proyectos</span>
                                </Link>
                            </li>
                            <li>
                                <Link
                                    to="/my-stories"
                                    onClick={closeMobile}
                                    className={`shell-nav-item ${isActive("/my-stories") ? "active" : ""}`}
                                    title="Mis Historias"
                                >
                                    <HiOutlineDocumentText className="shell-nav-icon" />
                                    <span className="shell-nav-label">Mis Historias</span>
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div className="shell-nav-section">
                        <span className="shell-nav-heading">CUENTA</span>
                        <ul className="shell-nav-list">
                            <li>
                                <Link
                                    to="/settings"
                                    onClick={closeMobile}
                                    className={`shell-nav-item ${isActive("/settings") ? "active" : ""}`}
                                    title="Perfil y Ajustes"
                                >
                                    <HiOutlineUserCircle className="shell-nav-icon" />
                                    <span className="shell-nav-label">Perfil y Ajustes</span>
                                </Link>
                            </li>
                            <li>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="shell-nav-item shell-nav-logout"
                                    title="Cerrar Sesión"
                                >
                                    <HiOutlineLogout className="shell-nav-icon" />
                                    <span className="shell-nav-label">Cerrar Sesión</span>
                                </button>
                            </li>
                        </ul>
                    </div>
                </nav>

                {realtimeStatus !== "disconnected" && (
                    <div className="shell-sidebar-footer">
                        <div className={`shell-ws-card ${realtimeStatus === "connected" ? "is-live" : "is-reconnecting"}`}>
                            <div className="shell-ws-title">
                                <span className="realtime-dot" />
                                <strong>
                                    {realtimeStatus === "connected"
                                        ? "Sincronización en vivo"
                                        : "Reconectando canal..."}
                                </strong>
                            </div>
                            <p>
                                Tus proyectos, historias y tareas se actualizan al instante vía WebSocket.
                            </p>
                        </div>
                    </div>
                )}
            </aside>

            {/* Columna principal: Topbar fija + Contenido */}
            <div className="shell-body">
                <header className="shell-topbar">
                    <div className="shell-topbar-left">
                        <button
                            type="button"
                            className="shell-icon-btn"
                            onClick={handleToggleMenu}
                            aria-label="Alternar menú lateral"
                            title="Menú"
                        >
                            <HiOutlineMenuAlt2 />
                        </button>

                        {isNotHomePage && (
                            <button
                                type="button"
                                className="shell-icon-btn"
                                onClick={() => navigate(-1)}
                                aria-label="Volver atrás"
                                title="Volver atrás"
                            >
                                <HiArrowLeft />
                            </button>
                        )}

                        <div className="shell-page-heading">
                            <span>{pageHeading}</span>
                        </div>
                    </div>

                    <div className="shell-topbar-right">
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
                            className={`shell-user-link ${isActive("/settings") ? "active" : ""}`}
                            title={displayName}
                        >
                            <span className="shell-user-avatar">{userInitial}</span>
                            <span className="shell-user-name">{shortName}</span>
                        </Link>
                    </div>
                </header>

                <main className="shell-main">
                    {children}
                </main>
            </div>

            <ConfirmModal
                isOpen={showLogoutConfirm}
                title="Cerrar sesión"
                message="¿Seguro que querés cerrar tu sesión actual?"
                confirmLabel="Cerrar sesión"
                variant="primary"
                onConfirm={handleConfirmLogout}
                onCancel={() => setShowLogoutConfirm(false)}
            />
        </div>
    );
}

export default AppShell;
