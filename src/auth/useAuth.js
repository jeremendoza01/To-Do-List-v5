import { createContext, useContext } from "react";

export const AuthContext = createContext({
    isAuthenticated: false,
    isLoading: false,
    accessToken: null,
    login: async () => {},
    register: async () => {},
    updateProfile: async () => {},
    logout: async () => {},
    user: null,
});

export const useAuth = () => useContext(AuthContext);
