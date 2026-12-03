import { HiOutlineHome } from "react-icons/hi";
import { Link } from "react-router-dom";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import "../Navbar/styles.css";

function NavbarLogin() {
    return (
        <header className="top-navbar">
            <div className="top-navbar-inner">
                <div className="top-navbar-left">
                    <Link
                        to="/"
                        className="navbar-icon-btn"
                        aria-label="Volver al inicio"
                        title="Volver al inicio"
                    >
                        <HiOutlineHome />
                    </Link>
                    <Link to="/" className="navbar-brand">
                        <span className="brand-dot" />
                        TASK TRACKER
                    </Link>
                </div>
                <div className="nav-auth-buttons">
                    <ThemeToggle />
                    <Link to="/" className="text-register">
                        Volver al Inicio
                    </Link>
                </div>
            </div>
        </header>
    );
}

export default NavbarLogin;
