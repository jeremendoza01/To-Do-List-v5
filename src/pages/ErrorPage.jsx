import { Link } from "react-router-dom";
import "./styles/styles-Dashboard.css";

const ErrorPage = () => {
    return (
        <div className="page-container" style={{ textAlign: "center", marginTop: "80px" }}>
            <div className="empty-state-card">
                <h1 style={{ fontSize: "3rem", color: "var(--primary)", margin: "0 0 12px" }}>404</h1>
                <h2>Página no encontrada</h2>
                <p>La ruta que estás buscando no existe o fue movida.</p>
                <Link to="/home" className="btn-primary" style={{ display: "inline-block", marginTop: "16px", textDecoration: "none" }}>
                    Volver al Inicio
                </Link>
            </div>
        </div>
    );
};

export default ErrorPage;
