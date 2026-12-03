import { useAuth } from '../auth/useAuth'
import { Navigate } from 'react-router-dom'
import LoadingScreen from '../components/LoadingScreen/LoadingScreen'

export const AuthRoute = ({ children }) => {
    const auth = useAuth()

    if (auth.isLoading) {
        return <LoadingScreen />
    }

    if (auth.isAuthenticated) {
        return <Navigate to={'/home'} />
    }

    return children
}