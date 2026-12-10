import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchEpicsById = (epicId) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchEpic = useCallback(async ({ silent = false } = {}) => {
        if (!epicId || !isAuthenticated) {
            setState({ data: null, loading: false });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true }));
        }

        try {
            const { data } = await apiClient.get(`/epics/${epicId}`);
            if (!data) {
                setState({ data: null, loading: false });
                return;
            }

            setState({
                data: {
                    ...data,
                    _id: data.id,
                    project: data.project_id,
                },
                loading: false,
            });
        } catch (error) {
            console.error("Error fetching epic:", error);
            setState({ data: null, loading: false });
        }
    }, [epicId, isAuthenticated]);

    useEffect(() => {
        fetchEpic();
    }, [fetchEpic]);

    return { ...state, refetch: fetchEpic };
};
