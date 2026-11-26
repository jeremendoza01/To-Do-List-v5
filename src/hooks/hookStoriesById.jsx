import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchStoryById = (idStory) => {
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const fetchStory = useCallback(async () => {
        if (!idStory) {
            setState({ data: null, loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("stories")
                .select("*")
                .eq("id", idStory)
                .maybeSingle();

            if (error || !data) {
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
    }, [idStory]);

    useEffect(() => {
        fetchStory();
    }, [fetchStory]);

    return { ...state, refetch: fetchStory };
};
