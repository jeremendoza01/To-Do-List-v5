import { createContext, useContext } from "react";

export const AuthContext = createContext({
    isAuthenticated: false,
    isLoading: false,
    login: async () => { },
    register: async () => { },
    updateProfile: async () => { },
    logout: () => { },
    user: null,
});

export const useAuth = () => useContext(AuthContext);
