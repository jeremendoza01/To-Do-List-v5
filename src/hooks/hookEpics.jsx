import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchEpics = (projectId) => {
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const fetchEpics = useCallback(async () => {
        if (!projectId) {
            setState({ data: [], loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("epics")
                .select("*")
                .eq("project_id", projectId)
                .order("created_at", { ascending: true });

            if (error) throw error;

            const normalized = (data || []).map((epic) => ({
                ...epic,
                _id: epic.id,
                project: epic.project_id,
            }));

            setState({ data: normalized, loading: false });
        } catch (err) {
            console.error(err);
            setState({ data: [], loading: false });
        }
    }, [projectId]);

    useEffect(() => {
        fetchEpics();
    }, [fetchEpics]);

    return { ...state, refetch: fetchEpics };
};
