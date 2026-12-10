import { useState } from "react";
import { HiOutlineMoon, HiOutlineSun } from "react-icons/hi";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import { useAuth } from "../auth/useAuth";
import { useTheme } from "../theme/useTheme";
import "./styles/styles-Settings.css";

function Settings() {
    const { logout, updateProfile, user } = useAuth();
    const { isDark, toggleTheme } = useTheme();

    const fullName = user?.name?.first
        ? `${user.name.first} ${user.name.last || ""}`.trim()
        : user?.username || "Usuario";

    const userInitials = (
        (user?.name?.first?.[0] || user?.username?.[0] || "U") +
        (user?.name?.last?.[0] || "")
    ).toUpperCase();

    const [editing, setEditing] = useState(false);
    const [firstName, setFirstName] = useState(user?.name?.first || "");
    const [lastName, setLastName] = useState(user?.name?.last || "");
    const [savedMsg, setSavedMsg] = useState("");

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        try {
            await updateProfile({ firstName, lastName });
            setEditing(false);
            setSavedMsg("Perfil actualizado correctamente.");
        } catch {
            setSavedMsg("No se pudo actualizar el perfil.");
        }
        setTimeout(() => setSavedMsg(""), 3500);
    };

    const handleLogout = () => {
        if (window.confirm("¿Estás seguro de que deseas cerrar sesión?")) {
            logout();
        }
    };

    return (
        <>
            <NavbarLogged />
            <div className="page-container settings-page">
                <div className="page-header-card">
                    <div>
                        <h1 className="page-title">Mi Perfil y Configuración</h1>
                        <p className="page-subtitle">
                            Consulta los datos de tu cuenta y administra tu sesión activa.
                        </p>
                    </div>
                </div>

                {savedMsg && <div className="dashboard-toast">{savedMsg}</div>}

                <div className="settings-grid">
                    <div className="profile-section">
                        <div className="profile-header-row">
                            <div className="profile-avatar-large">{userInitials}</div>
                            <div>
                                <h2 className="profile-display-name">{fullName}</h2>
                                <span className="profile-role-badge">Cuenta Activa</span>
                            </div>
                        </div>

                        {editing ? (
                            <form className="profile-edit-form" onSubmit={handleSaveProfile}>
                                <div className="form-row-grid">
                                    <div className="form-field">
                                        <label htmlFor="settings-first-name">Nombre</label>
                                        <input
                                            id="settings-first-name"
                                            name="firstName"
                                            type="text"
                                            autoComplete="given-name"
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label htmlFor="settings-last-name">Apellido</label>
                                        <input
                                            id="settings-last-name"
                                            name="lastName"
                                            type="text"
                                            autoComplete="family-name"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="form-actions-row">
                                    <button type="submit" className="btn-primary">
                                        Guardar Cambios
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-outline"
                                        onClick={() => setEditing(false)}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <>
                                <div className="profile-info-grid">
                                    <div className="info-item">
                                        <span className="info-label">Nombre Completo</span>
                                        <strong className="info-value">{fullName}</strong>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Nombre de Usuario</span>
                                        <strong className="info-value">
                                            @{user?.username || "No disponible"}
                                        </strong>
                                    </div>
                                    <div className="info-item">
                                        <span className="info-label">Correo Electrónico</span>
                                        <strong className="info-value">
                                            {user?.email || "No especificado"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="profile-actions-bar">
                                    <button
                                        type="button"
                                        className="btn-outline"
                                        onClick={() => {
                                            setFirstName(user?.name?.first || "");
                                            setLastName(user?.name?.last || "");
                                            setEditing(true);
                                        }}
                                    >
                                        Editar Nombre
                                    </button>
                                    <button
                                        type="button"
                                        className="button logout-button"
                                        onClick={handleLogout}
                                    >
                                        Cerrar Sesión
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="appearance-card">
                        <div className="appearance-info">
                            <h3 className="appearance-title">Apariencia</h3>
                            <p className="appearance-desc">
                                {isDark
                                    ? "Modo noche activado para reducir el brillo en pantalla."
                                    : "Modo claro activado. Podés cambiar al modo noche cuando quieras."}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="theme-switch-btn"
                            onClick={toggleTheme}
                        >
                            {isDark ? <HiOutlineSun /> : <HiOutlineMoon />}
                            <span>{isDark ? "Cambiar a Modo Claro" : "Activar Modo Noche"}</span>
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Settings;
