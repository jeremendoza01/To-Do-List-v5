import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { apiClient } from "../services/apiClient";

export const useFetchEpics = (projectId) => {
    const { isAuthenticated } = useAuth();
    const [state, setState] = useState({
        data: [],
        meta: null,
        loading: true,
    });

    const fetchEpics = useCallback(async ({ silent = false } = {}) => {
        if (!projectId || !isAuthenticated) {
            setState({ data: [], meta: null, loading: false });
            return;
        }

        if (!silent) {
            setState((prev) => ({ ...prev, loading: true }));
        }

        try {
            const { data = [], meta = null } = await apiClient.get(
                `/projects/${projectId}/epics?page=1&limit=100`
            );

            const normalized = data.map((epic) => ({
                ...epic,
                _id: epic.id,
                project: epic.project_id,
            }));

            setState({ data: normalized, meta, loading: false });
        } catch (err) {
            console.error(err);
            setState((prev) => ({
                data: silent ? prev.data : [],
                meta: silent ? prev.meta : null,
                loading: false,
            }));
        }
    }, [projectId, isAuthenticated]);

    useEffect(() => {
        fetchEpics();
    }, [fetchEpics]);

    return { ...state, refetch: fetchEpics };
};
