import { useContext, createContext, useState, useEffect } from "react";
import { API_URL } from "../api";
import { supabase } from "../utils/supabase";

const AuthContext = createContext({
    isAuthenticated: false,
    isLoading: false,
    login: async () => { },
    register: async () => { },
    logout: () => { },
    user: null
});

export const AuthProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Recupera el token y los datos de usuario de localStorage al iniciar la app
        try {
            const token = localStorage.getItem('authToken');
            const rawUser = localStorage.getItem('user');
            const storedUser = rawUser ? JSON.parse(rawUser) : null;

            if (token && storedUser) {
                setIsAuthenticated(true);
                setUser(storedUser);
            }
        } catch (error) {
            console.error('Error al recuperar la sesión:', error);
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const login = async (username, password) => {
        setIsLoading(true);
        try {
            const cleanInput = username.trim();

            // 1. Intentar autenticar primero contra la tabla users de Supabase
            const { data: sbUser, error: sbError } = await supabase
                .from('users')
                .select('*')
                .or(`username.eq.${cleanInput},email.eq.${cleanInput}`)
                .eq('password', password)
                .maybeSingle();

            if (!sbError && sbUser) {
                const formattedUser = {
                    _id: sbUser.id,
                    id: sbUser.id,
                    username: sbUser.username,
                    email: sbUser.email,
                    name: {
                        first: sbUser.first_name,
                        last: sbUser.last_name,
                    },
                };
                const sessionToken = `sb-${sbUser.id}`;
                localStorage.setItem('authToken', sessionToken);
                localStorage.setItem('user', JSON.stringify(formattedUser));
                setIsAuthenticated(true);
                setUser(formattedUser);
                return formattedUser;
            }

            // 2. Fallback a la API externa para usuarios existentes de prueba
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: cleanInput, password }),
            });

            if (!response.ok) throw new Error('Credenciales incorrectas');

            const { token, user: apiUser } = await response.json();
            localStorage.setItem('authToken', token);
            localStorage.setItem('user', JSON.stringify(apiUser));
            setIsAuthenticated(true);
            setUser(apiUser);
            return apiUser;
        } catch (err) {
            throw new Error(err.message || 'Error al iniciar sesión');
        } finally {
            setIsLoading(false);
        }
    };

    const register = async ({ firstName, lastName, username, email, password }) => {
        setIsLoading(true);
        try {
            const cleanUsername = username.trim();
            const cleanEmail = email.trim().toLowerCase();

            // Verificar si el usuario o email ya existe en Supabase
            const { data: existingUser } = await supabase
                .from('users')
                .select('id, username, email')
                .or(`username.eq.${cleanUsername},email.eq.${cleanEmail}`)
                .maybeSingle();

            if (existingUser) {
                if (existingUser.username === cleanUsername) {
                    throw new Error('El nombre de usuario ya está en uso.');
                }
                throw new Error('El correo electrónico ya está registrado.');
            }

            const { data: newUser, error: insertError } = await supabase
                .from('users')
                .insert([
                    {
                        username: cleanUsername,
                        email: cleanEmail,
                        password,
                        first_name: firstName.trim(),
                        last_name: lastName.trim(),
                    },
                ])
                .select()
                .single();

            if (insertError) {
                throw new Error(insertError.message || 'No se pudo crear la cuenta.');
            }

            const formattedUser = {
                _id: newUser.id,
                id: newUser.id,
                username: newUser.username,
                email: newUser.email,
                name: {
                    first: newUser.first_name,
                    last: newUser.last_name,
                },
            };

            const sessionToken = `sb-${newUser.id}`;
            localStorage.setItem('authToken', sessionToken);
            localStorage.setItem('user', JSON.stringify(formattedUser));
            setIsAuthenticated(true);
            setUser(formattedUser);
            return formattedUser;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, login, register, logout, user, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
