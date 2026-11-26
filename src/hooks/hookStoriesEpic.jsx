import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchStoriesEpic = (epicId) => {
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const fetchStories = useCallback(async () => {
        if (!epicId) {
            setState({ data: [], loading: false });
            return;
        }

        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("stories")
                .select("*")
                .eq("epic_id", epicId)
                .order("created", { ascending: true });

            if (error) throw error;

            const normalized = (data || []).map((story) => ({
                ...story,
                _id: story.id,
                epic: story.epic_id,
                assignedTo: story.assigned_to || [],
            }));

            setState({ data: normalized, loading: false });
        } catch (err) {
            console.error("Error fetching stories:", err);
            setState({ data: [], loading: false });
        }
    }, [epicId]);

    useEffect(() => {
        fetchStories();
    }, [fetchStories]);

    return { ...state, refetch: fetchStories };
};
