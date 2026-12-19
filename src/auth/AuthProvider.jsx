import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "./useAuth";
import {
    apiClient,
    clearAccessToken,
    registerAuthHandlers,
    restoreSessionOnce,
    setAccessToken,
} from "../services/apiClient";

const SESSION_HINT_KEY = "tasktracker_has_session";

const readSessionHint = () => {
    try {
        return localStorage.getItem(SESSION_HINT_KEY) === "1";
    } catch {
        return false;
    }
};

const writeSessionHint = (active) => {
    try {
        if (active) {
            localStorage.setItem(SESSION_HINT_KEY, "1");
        } else {
            localStorage.removeItem(SESSION_HINT_KEY);
        }
    } catch {
        // Ignorar si el almacenamiento local está bloqueado
    }
};

const toAppUser = (apiUser) => {
    if (!apiUser) return null;
    return {
        _id: apiUser.id,
        id: apiUser.id,
        username: apiUser.username || "",
        email: apiUser.email || "",
        role: apiUser.role || "USER",
        name: {
            first: apiUser.first_name || "",
            last: apiUser.last_name || "",
        },
    };
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [accessToken, setAccessTokenState] = useState(null);
    const [isLoading, setIsLoading] = useState(() => readSessionHint());

    const handleForcedSignOut = useCallback(() => {
        writeSessionHint(false);
        setAccessTokenState(null);
        setUser(null);
    }, []);

    useEffect(() => {
        registerAuthHandlers({
            onTokenChange: (nextToken) => setAccessTokenState(nextToken),
            onAuthFailure: handleForcedSignOut,
        });

        return () => {
            registerAuthHandlers({ onTokenChange: null, onAuthFailure: null });
        };
    }, [handleForcedSignOut]);

    useEffect(() => {
        // Limpia restos de sesiones antiguas basadas en localStorage
        try {
            localStorage.removeItem("token");
            localStorage.removeItem("authToken");
            localStorage.removeItem("user");
        } catch {
            // Ignorar si el almacenamiento local está bloqueado
        }

        // Solo consulta /auth/refresh si existe una bandera local de sesión previa
        // (evita el 401 innecesario en consola para visitantes sin sesión)
        if (!readSessionHint()) {
            setIsLoading(false);
            return undefined;
        }

        let isMounted = true;

        restoreSessionOnce()
            .then((sessionData) => {
                if (!isMounted) return;
                if (sessionData?.accessToken && sessionData?.user) {
                    writeSessionHint(true);
                    setAccessTokenState(sessionData.accessToken);
                    setUser(toAppUser(sessionData.user));
                } else {
                    writeSessionHint(false);
                    setAccessTokenState(null);
                    setUser(null);
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const login = async (username, password) => {
        const cleanIdentifier = String(username || "").trim();
        if (!cleanIdentifier) {
            throw new Error("Ingresá tu nombre de usuario.");
        }

        const { data } = await apiClient.post(
            "/auth/login",
            { username: cleanIdentifier, password },
            { skipAuthRefresh: true }
        );

        setAccessToken(data.accessToken);
        writeSessionHint(true);
        const appUser = toAppUser(data.user);
        setUser(appUser);
        return appUser;
    };

    const register = async ({ firstName, lastName, username, email = "", password }) => {
        const { data } = await apiClient.post(
            "/auth/register",
            {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                username: username.trim().toLowerCase(),
                email: email.trim(),
                password,
            },
            { skipAuthRefresh: true }
        );

        setAccessToken(data.accessToken);
        writeSessionHint(true);
        const appUser = toAppUser(data.user);
        setUser(appUser);
        return appUser;
    };

    const updateProfile = async ({ firstName, lastName }) => {
        if (!user?.id) return null;

        const { data } = await apiClient.patch("/users/me", {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
        });

        const appUser = toAppUser(data);
        setUser(appUser);
        return appUser;
    };

    const logout = async () => {
        try {
            await apiClient.post("/auth/logout", {}, { skipAuthRefresh: true });
        } catch {
            // Incluso si el servidor no responde, limpiamos el estado en memoria
        } finally {
            writeSessionHint(false);
            clearAccessToken();
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                isAuthenticated: Boolean(user && accessToken),
                accessToken,
                login,
                register,
                updateProfile,
                logout,
                user,
                isLoading,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
