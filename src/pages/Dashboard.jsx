import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import NavbarLogged from "../components/NavbarLogged/NavbarLogged";
import LoadingScreen from "../components/LoadingScreen/LoadingScreen";
import { supabase } from "../utils/supabase";
import "./styles/styles-Dashboard.css";

export const Dashboard = () => {
    const { user, isLoading } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [dbStatus, setDbStatus] = useState("Verificando conexión con Supabase...");
    const [loadingTasks, setLoadingTasks] = useState(true);

    useEffect(() => {
        const checkSupabaseConnection = async () => {
            setLoadingTasks(true);
            const { data, error } = await supabase
                .from("tasks")
                .select("id, name, description, done, created")
                .order("created", { ascending: true });

            if (error) {
                console.error("Error conectando a Supabase:", error);
                setDbStatus(`Error de conexión: ${error.message}`);
            } else {
                setTasks(data || []);
                setDbStatus("Conectado correctamente a Supabase Postgres ✅");
            }
            setLoadingTasks(false);
        };

        checkSupabaseConnection();
    }, []);

    if (isLoading) {
        return <LoadingScreen />;
    }

    return (
        <>
            <NavbarLogged />
            <div className="container-dashboard">
                {user && <h1 className="h1-user">Hola, {user.username}</h1>}
                <p className="p"><strong>Estado de Base de Datos:</strong> {dbStatus}</p>

                <div style={{ marginTop: "20px", textAlign: "left", maxWidth: "600px", margin: "20px auto" }}>
                    <h3>Tareas en Supabase ({tasks.length})</h3>
                    {loadingTasks ? (
                        <p>Cargando tareas desde Supabase...</p>
                    ) : tasks.length > 0 ? (
                        <ul>
                            {tasks.map((task) => (
                                <li key={task.id} style={{ padding: "8px 0", borderBottom: "1px solid #eee" }}>
                                    <strong>{task.done ? "✅" : "⏳"} {task.name}</strong> — {task.description}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p>No hay tareas registradas en Supabase todavía.</p>
                    )}
                </div>
            </div>
        </>
    );
};
