import '../Login/stylesLogin.css';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import NavbarLogin from '../NavbarLogin/NavbarLogin';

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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password.length < 4) {
            setError('La contraseña debe tener al menos 4 caracteres.');
            return;
        }

        if (password !== confirmPassword) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        try {
            await register({ firstName, lastName, username, email, password });
            navigate('/home');
        } catch (err) {
            setError(err.message || 'Error al registrar la cuenta.');
        }
    };

    return (
        <>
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
                            placeholder="Ej. juanperez"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />

                        <label>Correo Electrónico</label>
                        <input
                            className="input"
                            type="email"
                            placeholder="juan@ejemplo.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <label>Contraseña</label>
                        <input
                            className="input"
                            type="password"
                            placeholder="Mínimo 4 caracteres"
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

                    <button className="button-submit" type="submit">
                        Registrarse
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
