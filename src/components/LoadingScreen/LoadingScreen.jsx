import "./LoadingScreen.css";

const LoadingScreen = ({ inline = false, message = "Cargando contenido..." }) => (
    <div className={inline ? "loading-inline-container" : "loading-screen"}>
        <div className="loading-card">
            <div className="orbital-loader">
                <div className="orbital-ring ring-outer" />
                <div className="orbital-ring ring-middle" />
                <div className="orbital-core" />
            </div>
            <div className="loading-brand">TASK TRACKER</div>
            <p className="loading-message">{message}</p>
            <div className="loading-progress-track">
                <div className="loading-progress-bar" />
            </div>
        </div>
    </div>
);

export default LoadingScreen;
