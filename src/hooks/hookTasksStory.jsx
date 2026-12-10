import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchTasksStory = (storyId) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: [],
        meta: null,
        loading: true,
    });

    const fetchTasks = useCallback(async ({ silent = false } = {}) => {
        if (!storyId || !isAuthenticated) {
            setState({ data: [], meta: null, loading: false });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true }));
        }

        try {
            const { data = [], meta = null } = await apiClient.get(
                `/stories/${storyId}/tasks?page=1&limit=100`
            );

            const normalized = data.map((t) => ({
                ...t,
                _id: t.id,
                story: t.story_id,
            }));

            setState({ data: normalized, meta, loading: false });
        } catch (error) {
            console.error("Error fetching tasks:", error);
            setState((prev) => ({
                data: silent ? prev.data : [],
                meta: silent ? prev.meta : null,
                loading: false,
            }));
        }
    }, [storyId, isAuthenticated]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    return {
        data: state.data,
        meta: state.meta,
        loading: state.loading,
        refetch: fetchTasks,
    };
};
