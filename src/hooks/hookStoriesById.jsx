import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchStoryById = (idStory) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchStory = useCallback(async ({ silent = false } = {}) => {
        if (!idStory || !isAuthenticated) {
            setState({ data: null, loading: false });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true }));
        }

        try {
            const { data } = await apiClient.get(`/stories/${idStory}`);
            if (!data) {
                setState({ data: null, loading: false });
                return;
            }

            setState({
                data: {
                    ...data,
                    _id: data.id,
                    epic: data.epic_id,
                    assignedTo: data.assigned_to || [],
                },
                loading: false,
            });
        } catch (err) {
            console.error(err);
            setState({ data: null, loading: false });
        }
    }, [idStory, isAuthenticated]);

    useEffect(() => {
        fetchStory();
    }, [fetchStory]);

    return { ...state, refetch: fetchStory };
};
