import "./stylesLogin.css";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import NavbarLogin from "../NavbarLogin/NavbarLogin";

const Login = () => {
    const { login } = useAuth();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await login(username, password);
        } catch {
            setError("Credenciales incorrectas. Verifica tu usuario y contraseña.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <NavbarLogin />
            <div className="div-login">
                <form className="form" onSubmit={handleSubmit}>
                    <h1 className="h1-inicio">Iniciar Sesión</h1>
                    <p className="auth-subtitle">
                        Ingresa tus credenciales para acceder a tus proyectos
                    </p>
                    {error && <p className="error">{error}</p>}

                    <div className="div-usuario">
                        <label>Usuario o Correo Electrónico</label>
                        <input
                            className="input"
                            type="text"
                            placeholder="Ej. juanperez o juan@ejemplo.com"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />

                        <label>Contraseña</label>
                        <input
                            className="input"
                            type="password"
                            placeholder="Ingresa tu contraseña"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button className="button-submit" type="submit" disabled={submitting}>
                        {submitting ? "Ingresando..." : "Iniciar Sesión"}
                    </button>

                    <p className="auth-switch-text">
                        ¿No tienes una cuenta?{" "}
                        <Link to="/register" className="auth-switch-link">
                            Regístrate aquí
                        </Link>
                    </p>
                </form>
            </div>
        </>
    );
};

export default Login;
