import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    HiMenu,
    HiOutlineX,
    HiOutlineHome,
    HiOutlineViewGrid,
    HiOutlineFolder,
    HiOutlineDocumentText,
    HiOutlineLogin,
    HiOutlineUserAdd,
} from "react-icons/hi";
import { useAuth } from "../../auth/useAuth";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import BrandLogoMark from "../BrandLogo/BrandLogoMark";
import "./styles.css";

function Navbar() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const { isAuthenticated } = useAuth();
    const location = useLocation();

    const toggleSidebar = () => {
        setIsSidebarOpen((prev) => !prev);
    };

    const closeSidebar = () => {
        setIsSidebarOpen(false);
    };

    return (
        <>
            <header className="top-navbar">
                <div className="top-navbar-inner">
                    <div className="top-navbar-left">
                        <button
                            type="button"
                            className="navbar-icon-btn mobile-only-btn"
                            onClick={toggleSidebar}
                            aria-label="Abrir menú"
                        >
                            <HiMenu />
                        </button>
                        <Link to="/" className="navbar-brand">
                            <BrandLogoMark />
                            <span>Task Tracker</span>
                        </Link>
                    </div>

                    <div className="nav-auth-buttons">
                        <ThemeToggle />
                        {isAuthenticated ? (
                            <Link to="/home" className="text-login">
                                Ir a mi Panel →
                            </Link>
                        ) : (
                            <>
                                <Link to="/login" className="text-register">
                                    Iniciar Sesión
                                </Link>
                                <Link to="/register" className="text-login">
                                    Crear Cuenta
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {isSidebarOpen && (
                <div className="sidebar-backdrop" onClick={closeSidebar} />
            )}

            <aside className={`sidebar-drawer ${isSidebarOpen ? "open" : ""}`}>
                <div className="sidebar-header">
                    <Link to="/" className="navbar-brand" onClick={closeSidebar}>
                        <BrandLogoMark />
                        <span>Task Tracker</span>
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
                                to="/"
                                onClick={closeSidebar}
                                className={`sidebar-link ${location.pathname === "/" ? "active" : ""}`}
                            >
                                <HiOutlineHome className="sidebar-link-icon" aria-hidden="true" />
                                <span>Inicio</span>
                            </Link>
                        </li>
                        {isAuthenticated ? (
                            <>
                                <li>
                                    <Link
                                        to="/home"
                                        onClick={closeSidebar}
                                        className="sidebar-link"
                                    >
                                        <HiOutlineViewGrid className="sidebar-link-icon" aria-hidden="true" />
                                        <span>Mi Panel</span>
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        to="/my-projects"
                                        onClick={closeSidebar}
                                        className="sidebar-link"
                                    >
                                        <HiOutlineFolder className="sidebar-link-icon" aria-hidden="true" />
                                        <span>Mis Proyectos</span>
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        to="/my-stories"
                                        onClick={closeSidebar}
                                        className="sidebar-link"
                                    >
                                        <HiOutlineDocumentText className="sidebar-link-icon" aria-hidden="true" />
                                        <span>Mis Historias</span>
                                    </Link>
                                </li>
                            </>
                        ) : (
                            <>
                                <li>
                                    <Link
                                        to="/login"
                                        onClick={closeSidebar}
                                        className="sidebar-link"
                                    >
                                        <HiOutlineLogin className="sidebar-link-icon" aria-hidden="true" />
                                        <span>Iniciar Sesión</span>
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        to="/register"
                                        onClick={closeSidebar}
                                        className="sidebar-link"
                                    >
                                        <HiOutlineUserAdd className="sidebar-link-icon" aria-hidden="true" />
                                        <span>Crear Cuenta</span>
                                    </Link>
                                </li>
                            </>
                        )}
                    </ul>
                </nav>
            </aside>
        </>
    );
}

export default Navbar;
