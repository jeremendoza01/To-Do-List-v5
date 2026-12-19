import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import LoadingScreen from '../components/LoadingScreen/LoadingScreen';
import AppShell from '../components/AppShell/AppShell';

export const ProtectedRoute = () => {
    const auth = useAuth();

    if (auth.isLoading) {
        return <LoadingScreen />;
    }

    return auth.isAuthenticated ? (
        <AppShell>
            <Outlet />
        </AppShell>
    ) : (
        <Navigate to={'/'} />
    );
};
