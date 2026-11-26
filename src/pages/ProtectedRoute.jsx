import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import LoadingScreen from '../components/LoadingScreen/LoadingScreen'

export const ProtectedRoute = () => {
    const auth = useAuth()

    if (auth.isLoading) {
        return <LoadingScreen />
    }

    return auth.isAuthenticated ? <Outlet /> : <Navigate to={'/'} />
}

export const ProtetedRoute = ProtectedRoute
