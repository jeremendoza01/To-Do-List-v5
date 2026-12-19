import '../Login/stylesLogin.css';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { USERNAME_PATTERN } from '../../auth/authConfig';
import NavbarLogin from '../NavbarLogin/NavbarLogin';
import LoadingScreen from '../LoadingScreen/LoadingScreen';

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!USERNAME_PATTERN.test(username.trim().toLowerCase())) {
            setError('El usuario debe tener entre 3 y 30 caracteres (letras, números, punto, guion o guion bajo).');
            return;
        }

        if (password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        setSubmitting(true);
        try {
            await register({ firstName, lastName, username, email, password });
            navigate('/home');
        } catch (err) {
            setError(err.message || 'Error al registrar la cuenta.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            {submitting && <LoadingScreen overlay message="Creando tu cuenta..." />}
            <NavbarLogin />
            <div className="div-login">
                <form className="form form-register" onSubmit={handleSubmit}>
                    <h1 className="h1-inicio">Crear Cuenta</h1>
                    <p className="auth-subtitle">
                        Completá tus datos para empezar a organizar tus proyectos
                    </p>
                    {error && <p className="error">{error}</p>}

                    <div className="div-usuario">
                        <div className="register-row">
                            <div className="register-field">
                                <label htmlFor="register-first-name">Nombre</label>
                                <input
                                    id="register-first-name"
                                    name="firstName"
                                    className="input"
                                    type="text"
                                    autoComplete="given-name"
                                    placeholder="Ej. Juan"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="register-field">
                                <label htmlFor="register-last-name">Apellido</label>
                                <input
                                    id="register-last-name"
                                    name="lastName"
                                    className="input"
                                    type="text"
                                    autoComplete="family-name"
                                    placeholder="Ej. Pérez"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <label htmlFor="register-username">Nombre de Usuario</label>
                        <input
                            id="register-username"
                            name="username"
                            className="input"
                            type="text"
                            autoComplete="username"
                            placeholder="Ej. juanperez"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />

                        <label htmlFor="register-email">Correo Electrónico (opcional)</label>
                        <input
                            id="register-email"
                            name="email"
                            className="input"
                            type="email"
                            autoComplete="email"
                            placeholder="Opcional — ej. juan@ejemplo.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />

                        <label htmlFor="register-password">Contraseña</label>
                        <input
                            id="register-password"
                            name="password"
                            className="input"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Mínimo 6 caracteres"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <label htmlFor="register-confirm-password">Confirmar Contraseña</label>
                        <input
                            id="register-confirm-password"
                            name="confirmPassword"
                            className="input"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Repetí tu contraseña"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button className="button-submit" type="submit" disabled={submitting}>
                        {submitting ? 'Registrando...' : 'Registrarse'}
                    </button>

                    <p className="auth-switch-text">
                        ¿Ya tenés una cuenta?{' '}
                        <Link to="/login" className="auth-switch-link">
                            Iniciá sesión acá
                        </Link>
                    </p>
                </form>
            </div>
        </>
    );
};

export default Register;
