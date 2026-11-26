import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchEpicsById = (epicId) => {
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchEpic = useCallback(async () => {
        if (!epicId) {
            setState({ data: null, loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("epics")
                .select("*")
                .eq("id", epicId)
                .maybeSingle();

            if (error || !data) {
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
    }, [epicId]);

    useEffect(() => {
        fetchEpic();
    }, [fetchEpic]);

    return { ...state, refetch: fetchEpic };
};
