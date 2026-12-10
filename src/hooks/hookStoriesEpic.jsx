import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchStoriesEpic = (epicId) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: [],
        meta: null,
        loading: true,
    });

    const fetchStories = useCallback(async ({ silent = false } = {}) => {
        if (!epicId || !isAuthenticated) {
            setState({ data: [], meta: null, loading: false });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true }));
        }

        try {
            const { data = [], meta = null } = await apiClient.get(
                `/epics/${epicId}/stories?page=1&limit=100`
            );

            const normalized = data.map((story) => ({
                ...story,
                _id: story.id,
                epic: story.epic_id,
                assignedTo: story.assigned_to || [],
            }));

            setState({ data: normalized, meta, loading: false });
        } catch (err) {
            console.error("Error fetching stories:", err);
            setState((prev) => ({
                data: silent ? prev.data : [],
                meta: silent ? prev.meta : null,
                loading: false,
            }));
        }
    }, [epicId, isAuthenticated]);

    useEffect(() => {
        fetchStories();
    }, [fetchStories]);

    return { ...state, refetch: fetchStories };
};
