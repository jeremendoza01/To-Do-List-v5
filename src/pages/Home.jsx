import { Link } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import "./styles/styles-Home.css";

const FEATURES = [
    {
        id: 1,
        icon: "📂",
        title: "Organiza Proyectos y Épicas",
        description: "Estructura tu trabajo jerárquicamente en proyectos, épicas, historias de usuario y tareas.",
        stats: "Estructura ágil completa",
        color: "#17a2b8",
    },
    {
        id: 2,
        icon: "📈",
        title: "Seguimiento en Tiempo Real",
        description: "Visualiza el porcentaje de avance y estado de cada historia desde tu panel principal.",
        stats: "Métricas al instante",
        color: "#38a169",
    },
    {
        id: 3,
        icon: "📝",
        title: "Historias de Usuario",
        description: "Asigna puntos de esfuerzo, estados de avance y responsables para cada requerimiento.",
        stats: "Control por estados",
        color: "#805ad5",
    },
    {
        id: 4,
        icon: "✅",
        title: "Gestión Rápida de Tareas",
        description: "Crea, edita, filtra y marca tareas como completadas con un solo clic.",
        stats: "Flujo sin fricciones",
        color: "#3182ce",
    },
    {
        id: 5,
        icon: "👥",
        title: "Trabajo Colaborativo",
        description: "Mantén a todo el equipo alineado con visibilidad clara sobre propietarios y miembros.",
        stats: "Equipos sincronizados",
        color: "#dd6b20",
    },
    {
        id: 6,
        icon: "🔒",
        title: "Cuentas Personalizadas",
        description: "Regístrate en segundos y accede a tus proyectos desde cualquier dispositivo.",
        stats: "Acceso seguro 24/7",
        color: "#0d9488",
    },
];

const LandingFeatureCard = ({ feature }) => (
    <div className="landing-feature-card">
        <div
            className="landing-feature-icon"
            style={{ backgroundColor: `${feature.color}18`, color: feature.color }}
        >
            <span>{feature.icon}</span>
        </div>
        <h2 className="landing-feature-title">{feature.title}</h2>
        <p className="landing-feature-description">{feature.description}</p>
        <span className="landing-feature-stats" style={{ color: feature.color }}>
            {feature.stats}
        </span>
    </div>
);

const HomePage = () => {
    return (
        <div className="home-container">
            <Navbar />
            <main className="main-content">
                <section className="hero-section">
                    <span className="hero-badge">Gestión Ágil de Proyectos</span>
                    <h1 className="hero-title">
                        Organiza tus Proyectos y Tareas con Claridad
                    </h1>
                    <p className="hero-subtitle">
                        Planifica épicas, prioriza historias de usuario y haz seguimiento del progreso de tu equipo en un solo lugar.
                    </p>
                    <div className="hero-cta-group">
                        <Link to="/register" className="hero-btn-primary">
                            Comenzar Gratis →
                        </Link>
                        <Link to="/login" className="hero-btn-secondary">
                            Iniciar Sesión
                        </Link>
                    </div>
                </section>

                <section className="features-grid">
                    {FEATURES.map((feature) => (
                        <LandingFeatureCard key={feature.id} feature={feature} />
                    ))}
                </section>
            </main>

            <footer className="footer">
                <div className="footer-content">
                    <p className="footer-text">
                        © 2026 Task Tracker Pro — Plataforma de gestión de proyectos y tareas
                    </p>
                </div>
            </footer>
        </div>
    );
};

export default HomePage;
