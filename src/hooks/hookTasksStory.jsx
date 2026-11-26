import { useCallback, useEffect, useState } from "react";
import { API_URL } from "../api";

export const useFetchTasksStory = (storyId) => {
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const fetchTasks = useCallback(async () => {
        if (!storyId) {
            console.warn('No storyId provided.');
            setState({ data: [], loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const url = `${API_URL}/stories/${storyId}/tasks`;
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-type': 'application/json',
                    auth: localStorage.getItem('authToken'),
                },
            });

            if (!response.ok) {
                console.error(`Error HTTP: ${response.status}`);
                setState({ data: [], loading: false });
                return;
            }

            const result = await response.json();
            setState({ data: result.data || [], loading: false });
        } catch (error) {
            console.error("Error fetching tasks:", error);
            setState({ data: [], loading: false });
        }
    }, [storyId]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    return {
        data: state.data,
        loading: state.loading,
        refetch: fetchTasks, // Proveer refetch para recargar las tareas
    };
};


