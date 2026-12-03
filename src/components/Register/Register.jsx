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
                    {error && <p className="error">{error}</p>}

                    <div className="div-usuario">
                        <div className="register-row">
                            <div className="register-field">
                                <label>Nombre</label>
                                <input
                                    className="input"
                                    type="text"
                                    placeholder="Ej. Juan"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="register-field">
                                <label>Apellido</label>
                                <input
                                    className="input"
                                    type="text"
                                    placeholder="Ej. Pérez"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <label>Nombre de Usuario</label>
                        <input
                            className="input"
                            type="text"
                            autoComplete="username"
                            placeholder="Ej. juanperez"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />

                        <label>Correo Electrónico (opcional)</label>
                        <input
                            className="input"
                            type="text"
                            placeholder="Opcional — ej. juan@ejemplo.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />

                        <label>Contraseña</label>
                        <input
                            className="input"
                            type="password"
                            placeholder="Mínimo 6 caracteres"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <label>Confirmar Contraseña</label>
                        <input
                            className="input"
                            type="password"
                            placeholder="Repite tu contraseña"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button className="button-submit" type="submit" disabled={submitting}>
                        {submitting ? 'Registrando...' : 'Registrarse'}
                    </button>

                    <p className="auth-switch-text">
                        ¿Ya tienes una cuenta?{' '}
                        <Link to="/login" className="auth-switch-link">
                            Inicia sesión aquí
                        </Link>
                    </p>
                </form>
            </div>
        </>
    );
};

export default Register;
