
import axios from "axios";

const API = axios.create({
    baseURL: "http://localhost:5000/api",
    headers: {
        "Content-Type": "application/json",
    },
});


export const planJourney = async (
    source,
    destination,
    transportMode = "any",
    travelDate = new Date().toLocaleDateString("en-CA")
) => {
    const response = await API.post("/journeys/plan", {
        source,
        destination,
        transportMode,
        travelDate,
    });

    return response.data;
};


// Get saved journeys
export const getSavedJourneys = async (token) => {
    const response = await API.get("/saved-journeys", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};

// Save a journey
export const saveJourney = async (journey, token) => {
    const response = await API.post("/saved-journeys", journey, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};

// Delete a saved journey
export const deleteSavedJourney = async (id, token) => {
    const response = await API.delete(`/saved-journeys/${id}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};

// Get journey history
export const getHistory = async (token) => {
    const response = await API.get("/history", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};

// Add a journey to history
export const addHistory = async (journey, token) => {
    const response = await API.post("/history", journey, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};

// Delete one history entry
export const deleteHistory = async (id, token) => {
    const response = await API.delete(`/history/${id}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};

// Clear all journey history
export const clearHistory = async (token) => {
    const response = await API.delete("/history/clear", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};
// Get nearby/searchable transport stops
export const getStops = async (search = "", page = 1, limit = 20) => {
    const response = await API.get("/stops", {
        params: {
            search,
            page,
            limit,
        },
    });

    return response.data;
};

export const getNearbyStops = async (latitude, longitude, radius = 3) => {
    const response = await API.get("/stops/nearby", {
        params: { latitude, longitude, radius },
    });

    return response.data;
};

// Search places and addresses using OpenStreetMap
export const searchLocations = async (query) => {
    const response = await axios.get(
        "https://nominatim.openstreetmap.org/search",
        {
            params: {
                q: query,
                format: "jsonv2",
                limit: 5,
                countrycodes: "in",
            },
            headers: {
                "Accept-Language": "en",
            },
        }
    );

    return response.data;
};
// Get live bus positions
export const getLiveVehicles = async () => {
    const response = await API.get("/live-vehicles");
    return response.data;
};
export default API;
