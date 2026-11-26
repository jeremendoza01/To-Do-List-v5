import { useCallback, useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

export const useFetchStories = () => {
    const [state, setState] = useState({
        data: [],
        loading: true,
    });

    const fetchStories = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true }));
        try {
            const { data, error } = await supabase
                .from("stories")
                .select("*")
                .order("created", { ascending: false });

            if (error) throw error;

            const normalized = (data || []).map((story) => ({
                ...story,
                _id: story.id,
                epic: story.epic_id,
                assignedTo: story.assigned_to || [],
            }));

            setState({ data: normalized, loading: false });
        } catch (err) {
            console.error("Error en fetchStories:", err);
            setState({ data: [], loading: false });
        }
    }, []);

    useEffect(() => {
        fetchStories();
    }, [fetchStories]);

    return { ...state, refetch: fetchStories };
};

export const hookStories = useFetchStories;
export default useFetchStories;
