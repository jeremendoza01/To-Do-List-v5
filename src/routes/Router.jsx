import { createBrowserRouter } from "react-router-dom"
import Home from "../pages/Home"
import { Epic } from "../pages/Epic"
import { MyProjects } from "../pages/MyProjects"
import { Story } from "../pages/Story"
import Login from "../components/Login/Login"
import Register from "../components/Register/Register"
import { MyStories } from "../pages/MyStories"
import ProjectDetails from "../pages/ProjectDetails"
import Settings from "../pages/Settings"
import { ProtectedRoute } from "../pages/ProtectedRoute"
import { Dashboard } from "../pages/Dashboard"
import { AuthRoute } from "../pages/AuthRoute"
import ErrorPage from "../pages/ErrorPage"

const router = createBrowserRouter([
    {
        path: "/",
        errorElement: <ErrorPage />,
        element: (
            <AuthRoute>
                <Home />
            </AuthRoute>
        ),
    },
    {
        path: "/login",
        errorElement: <ErrorPage />,
        element: (
            <AuthRoute>
                <Login />
            </AuthRoute>
        ),
    },
    {
        path: "/register",
        errorElement: <ErrorPage />,
        element: (
            <AuthRoute>
                <Register />
            </AuthRoute>
        ),
    },
    {
        path: '/',
        errorElement: <ErrorPage />,
        element: <ProtectedRoute />,
        children: [
            {
                path: '/home',
                element: <Dashboard />
            },
            {
                path: "/my-projects",
                element: <MyProjects />,
            },
            {
                path: "/my-projects/:projectId",
                element: <ProjectDetails />,
            },
            {
                path: "/my-projects/:projectId/:epicId",
                element: <Epic />,
            },
            {
                path: "/my-projects/:projectId/:epicId/:storyId",
                element: <Story />,
            },
            {
                path: "/my-stories",
                element: <MyStories />,
            },
            {
                path: "/my-stories/:storyId",
                element: <Story />,
            },
            {
                path: "/settings",
                element: <Settings />,
            }
        ]
    }
]);

export default router;