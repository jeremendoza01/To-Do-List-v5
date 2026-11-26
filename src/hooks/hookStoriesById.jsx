import { useEffect, useState } from "react";
import { API_URL } from "../api"

export const useFetchStoryById = (idStory) => {
    const [state, setState] = useState({
        data: null,
        loading: true,
    });

    const getStoryById = async (idStory) => {
        const url = `${API_URL}/stories/${idStory}`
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

        const { data } = await resp.json()

        return data;
    }

    useEffect(() => {
        if (!idStory) {
            setState({
                data: null,
                loading: false
            });
            return;
        }

        getStoryById(idStory)
            .then(story =>
                setState({
                    data: story,
                    loading: false
                })
            )
            .catch((err) => {
                console.log(err)
                setState({
                    data: null,
                    loading: false
                })
            })
    }, [idStory])

    return state;
};
