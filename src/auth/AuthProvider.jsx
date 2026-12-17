import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "./useAuth";
import {
    apiClient,
    clearAccessToken,
    registerAuthHandlers,
    restoreSessionOnce,
    setAccessToken,
} from "../services/apiClient";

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
    const [isLoading, setIsLoading] = useState(true);

    const handleForcedSignOut = useCallback(() => {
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
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");

        let isMounted = true;

        restoreSessionOnce()
            .then((sessionData) => {
                if (!isMounted) return;
                if (sessionData?.accessToken && sessionData?.user) {
                    setAccessTokenState(sessionData.accessToken);
                    setUser(toAppUser(sessionData.user));
                } else {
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
