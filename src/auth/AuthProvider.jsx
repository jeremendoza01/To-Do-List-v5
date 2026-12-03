import { useState, useEffect } from "react";
import { supabase } from "../utils/supabase";
import { AuthContext } from "./useAuth";
import { toAuthEmail } from "./authConfig";

const toAppUser = (authUser) => {
    if (!authUser) return null;
    const meta = authUser.user_metadata || {};
    return {
        _id: authUser.id,
        id: authUser.id,
        username: meta.username || authUser.email?.split("@")[0] || "",
        email: meta.contact_email || "",
        name: {
            first: meta.first_name || "",
            last: meta.last_name || "",
        },
    };
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Limpia restos de la sesión antigua basada en localStorage
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");

        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(toAppUser(session?.user));
            setIsLoading(false);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(toAppUser(session?.user));
        });

        return () => subscription.unsubscribe();
    }, []);

    const login = async (username, password) => {
        const cleanUsername = username.trim().toLowerCase();
        if (!cleanUsername) {
            throw new Error("Ingresa tu nombre de usuario.");
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email: toAuthEmail(cleanUsername),
            password,
        });

        if (error) {
            if (/email not confirmed/i.test(error.message)) {
                throw new Error(
                    "Desactiva 'Confirm email' en Supabase → Authentication → Providers → Email."
                );
            }
            throw new Error("Credenciales incorrectas. Verifica tu usuario y contraseña.");
        }

        const appUser = toAppUser(data.user);
        setUser(appUser);
        return appUser;
    };

    const register = async ({ firstName, lastName, username, email = "", password }) => {
        const cleanUsername = username.trim().toLowerCase();
        const cleanContactEmail = email.trim();

        const { data, error } = await supabase.auth.signUp({
            email: toAuthEmail(cleanUsername),
            password,
            options: {
                data: {
                    username: cleanUsername,
                    first_name: firstName.trim(),
                    last_name: lastName.trim(),
                    contact_email: cleanContactEmail,
                },
            },
        });

        if (error) {
            if (/already registered/i.test(error.message)) {
                throw new Error("El nombre de usuario ya está en uso.");
            }
            throw new Error(error.message || "No se pudo crear la cuenta.");
        }

        if (!data.session) {
            throw new Error(
                "La cuenta se creó pero requiere confirmación. Desactiva 'Confirm email' en Supabase → Authentication → Providers → Email."
            );
        }

        const appUser = toAppUser(data.user);
        setUser(appUser);
        return appUser;
    };

    const updateProfile = async ({ firstName, lastName }) => {
        if (!user?.id) return;
        const first = firstName.trim();
        const last = lastName.trim();

        const { data, error: authError } = await supabase.auth.updateUser({
            data: { first_name: first, last_name: last },
        });
        if (authError) {
            throw new Error(authError.message || "No se pudo actualizar el perfil.");
        }

        const { error: dbError } = await supabase
            .from("users")
            .update({ first_name: first, last_name: last })
            .eq("id", user.id);

        if (dbError) {
            throw new Error(dbError.message || "No se pudo actualizar el perfil.");
        }

        const appUser = toAppUser(data.user);
        setUser(appUser);
        return appUser;
    };

    const logout = async () => {
        await supabase.auth.signOut();
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                isAuthenticated: !!user,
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
