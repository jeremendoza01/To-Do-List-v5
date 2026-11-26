import Register from "../components/Register/Register";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";

export const RegisterPage = () => {
    const auth = useAuth();

    if (auth.isLoading) {
        return <LoadingScreen />;
    }

    if (auth.isAuthenticated) {
        return <Navigate to="/home" />;
    }

    return <Register />;
};
