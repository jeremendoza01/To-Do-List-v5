import { HiArrowLeft } from "react-icons/hi";
import { Link } from "react-router-dom";
import ThemeToggle from "../ThemeToggle/ThemeToggle";
import BrandLogoMark from "../BrandLogo/BrandLogoMark";
import "../Navbar/styles.css";

function NavbarLogin() {
    return (
        <header className="top-navbar">
            <div className="top-navbar-inner">
                <div className="top-navbar-left">
                    <Link to="/" className="navbar-brand">
                        <BrandLogoMark />
                        <span>Task Tracker</span>
                    </Link>
                </div>
                <div className="nav-auth-buttons">
                    <ThemeToggle />
                    <Link to="/" className="text-register nav-back-home">
                        <HiArrowLeft aria-hidden="true" />
                        <span>Volver al inicio</span>
                    </Link>
                </div>
            </div>
        </header>
    );
}

export default NavbarLogin;
