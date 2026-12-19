import { Link } from "react-router-dom";
import Navbar from "../components/Navbar/Navbar";
import "./styles/styles-Home.css";

const FEATURES = [
    {
        id: 1,
        icon: "📂",
        title: "Organizá Proyectos y Épicas",
        description: "Estructurá tu trabajo jerárquicamente en proyectos, épicas, historias de usuario y tareas.",
        stats: "Estructura ágil completa",
        accent: "indigo",
    },
    {
        id: 2,
        icon: "📈",
        title: "Seguimiento en Tiempo Real",
        description: "Visualizá el porcentaje de avance y estado de cada historia desde tu panel principal.",
        stats: "Métricas al instante",
        accent: "emerald",
    },
    {
        id: 3,
        icon: "📝",
        title: "Historias de Usuario",
        description: "Asigná puntos de esfuerzo, estados de avance y responsables para cada requerimiento.",
        stats: "Control por estados",
        accent: "violet",
    },
    {
        id: 4,
        icon: "✅",
        title: "Gestión Rápida de Tareas",
        description: "Creá, editá, filtrá y marcá tareas como completadas con un solo clic.",
        stats: "Flujo sin fricciones",
        accent: "sky",
    },
    {
        id: 5,
        icon: "👥",
        title: "Trabajo Colaborativo",
        description: "Mantené a todo el equipo alineado con visibilidad clara sobre propietarios y miembros.",
        stats: "Equipos sincronizados",
        accent: "amber",
    },
    {
        id: 6,
        icon: "🔒",
        title: "Cuentas Personalizadas",
        description: "Registrate en segundos y accedé a tus proyectos desde cualquier dispositivo.",
        stats: "Acceso seguro 24/7",
        accent: "teal",
    },
];

const LandingFeatureCard = ({ feature }) => (
    <div className={`landing-feature-card feature-${feature.accent}`}>
        <div className="landing-feature-icon" aria-hidden="true">
            <span>{feature.icon}</span>
        </div>
        <h2 className="landing-feature-title">{feature.title}</h2>
        <p className="landing-feature-description">{feature.description}</p>
        <span className="landing-feature-stats">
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
                        Organizá tus Proyectos y Tareas con Claridad
                    </h1>
                    <p className="hero-subtitle">
                        Planificá épicas, priorizá historias de usuario y seguí el progreso de tu equipo en un solo lugar.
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
                        © 2026 Task Tracker — Plataforma de gestión ágil de proyectos y tareas
                    </p>
                </div>
            </footer>
        </div>
    );
};

export default HomePage;
