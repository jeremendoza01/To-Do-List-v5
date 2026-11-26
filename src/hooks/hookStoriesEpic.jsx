import { useEffect, useState } from "react"
import { API_URL } from "../api"

export const useFetchStoriesEpic = (epicId) => {

    const [state, setState] = useState({
        data: [],
        loading: true
    })

    const getStoriesEpic = async (epicId) => {
        const url = `${API_URL}/epics/${epicId}/stories`
        const resp = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                auth: localStorage.getItem('authToken'),
            }
        })

        if (!resp.ok) {
            throw new Error(`Error: ${resp.status}`);
        }

        const { data } = await resp.json();
        return data || [];
    }


    useEffect(() => {
        if (!epicId) {
            console.error("No epicId provided!");
            setState({
                data: [],
                loading: false
            });
            return; // Termina early si no se proporciona epicId
        }
        getStoriesEpic(epicId)
            .then(stories => {
                setState({
                    data: stories,
                    loading: false
                });
            })
            .catch((err) => {
                console.error("Error fetching stories:", err);
                setState({
                    data: [],
                    loading: false
                });
            });
    }, [epicId]);

    return state;
}