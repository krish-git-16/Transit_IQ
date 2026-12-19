import { useEffect, useState } from "react";

import {
    MapPin,
    ArrowUpDown,
    Search,
    Bus,
    Clock,
    ArrowRight,
    Train,
    Bookmark,
    CalendarDays,
    Route,
    Repeat,
} from "lucide-react";

import TransitMap from "../components/TransitMap";

import {
    planJourney,
    addHistory,
    saveJourney,
    getStops,
    getNearbyStops,
    searchLocations,
} from "../services/api";

// Today's local date in YYYY-MM-DD format.
function getLocalDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getSavedSettings() {
    try {
        const settings = JSON.parse(
            localStorage.getItem("transitiq_settings")
        );

        return {
            transport: settings?.transport || "Bus",
            distanceUnit: settings?.distanceUnit || "Kilometers",
        };
    } catch {
        return {
            transport: "Bus",
            distanceUnit: "Kilometers",
        };
    }
}

function getTransportMode(transport) {
    switch (transport) {
        case "Bus":
            return "bus";
        case "Metro":
            return "metro";
        case "Bus + Metro":
            return "any";
        default:
            return "bus";
    }
}

function formatDistance(distance, unit) {
    const km = Number(distance);

    if (!Number.isFinite(km)) {
        return "N/A";
    }

    if (unit === "Miles") {
        return `${(km * 0.621371).toFixed(2)} miles`;
    }

    return `${km.toFixed(2)} km`;
}

function formatDuration(minutes) {
    const value = Number(minutes);

    if (!Number.isFinite(value)) {
        return "N/A";
    }

    const hours = Math.floor(value / 60);
    const remainingMinutes = value % 60;

    if (hours > 0) {
        return `${hours} hr ${remainingMinutes} min`;
    }

    return `${remainingMinutes} min`;
}

// Bus stop and place autocomplete.
function StopAutocomplete({
    label,
    value,
    onChange,
    onSelect,
    placeholder,
    iconColor,
}) {
    const [stopSuggestions, setStopSuggestions] = useState([]);
    const [placeSuggestions, setPlaceSuggestions] = useState([]);
    const [nearbySuggestions, setNearbySuggestions] = useState([]);

    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const [loadingNearby, setLoadingNearby] = useState(false);

    const [open, setOpen] = useState(false);
    const [selectedPlace, setSelectedPlace] = useState(null);

    useEffect(() => {
        const searchValue = value.trim();

        if (searchValue.length < 2) {
            setStopSuggestions([]);
            setPlaceSuggestions([]);
            setNearbySuggestions([]);
            setSelectedPlace(null);
            setLoadingSuggestions(false);
            return;
        }

        let cancelled = false;

        const timer = setTimeout(async () => {
            try {
                setLoadingSuggestions(true);
                setSelectedPlace(null);
                setNearbySuggestions([]);

                const stopPromise = getStops(searchValue, 1, 10)
                    .then((response) => {
                        if (!cancelled) {
                            const rows = Array.isArray(response)
                                ? response
                                : Array.isArray(response?.data)
                                    ? response.data
                                    : Array.isArray(response?.stops)
                                        ? response.stops
                                        : [];

                            setStopSuggestions(rows);
                            setOpen(true);
                        }
                    })
                    .catch((error) => {
                        console.error("Bus stop search failed:", error);
                    });

                const placePromise = searchLocations(searchValue)
                    .then((response) => {
                        if (!cancelled) {
                            setPlaceSuggestions(
                                Array.isArray(response) ? response : []
                            );
                            setOpen(true);
                        }
                    })
                    .catch((error) => {
                        console.error("Place search failed:", error);
                    });

                await Promise.all([stopPromise, placePromise]);

                
            } catch (error) {
                console.error("Location suggestions failed:", error);

                if (!cancelled) {
                    setStopSuggestions([]);
                    setPlaceSuggestions([]);
                }
            } finally {
                if (!cancelled) {
                    setLoadingSuggestions(false);
                }
            }
        }, 500);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [value]);

    // Select a bus stop directly.
    function handleStopSelect(stop) {
        onSelect(stop);

        setStopSuggestions([]);
        setPlaceSuggestions([]);
        setNearbySuggestions([]);
        setSelectedPlace(null);
        setOpen(false);
    }

    // Select a place and find bus stops around it.
    async function handlePlaceSelect(place) {
        setSelectedPlace(place);

        setStopSuggestions([]);
        setPlaceSuggestions([]);
        setNearbySuggestions([]);

        setLoadingNearby(true);
        setOpen(true);

        try {
            const latitude = Number(place.lat);
            const longitude = Number(place.lon);

            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                throw new Error("Invalid place coordinates.");
            }

            const response = await getNearbyStops(
                latitude,
                longitude,
                3
            );

            const rows = Array.isArray(response?.data)
                ? response.data
                : [];

            setNearbySuggestions(rows);
        } catch (error) {
            console.error("Nearby bus stops failed:", error);
            setNearbySuggestions([]);
        } finally {
            setLoadingNearby(false);
        }
    }

    // Select a nearby bus stop after choosing a place.
    function handleNearbyStopSelect(stop) {
        onSelect(stop);

        setStopSuggestions([]);
        setPlaceSuggestions([]);
        setNearbySuggestions([]);
        setSelectedPlace(null);
        setOpen(false);
    }

    const hasSuggestions =
        stopSuggestions.length > 0 ||
        placeSuggestions.length > 0 ||
        nearbySuggestions.length > 0;

    return (
        <div className="relative">
            <label className="mb-2 block text-sm font-medium text-slate-600">
                {label}
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-blue-500">
                <MapPin className={iconColor} size={20} />

                <input
                    type="text"
                    value={value}
                    onFocus={() => {
                        if (value.trim().length >= 2) {
                            setOpen(true);
                        }
                    }}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setOpen(true);
                    }}
                    onBlur={() => {
                        setTimeout(() => setOpen(false), 200);
                    }}
                    placeholder={placeholder}
                    className="w-full bg-transparent text-sm outline-none"
                    autoComplete="off"
                />

                {loadingSuggestions && (
                    <span className="shrink-0 text-xs text-slate-400">
                        Searching...
                    </span>
                )}
            </div>

            {open && (
                <div className="absolute left-0 right-0 top-full z-[1100] mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">

                    {/* Nearby bus stops after selecting a place */}
                    {selectedPlace && (
                        <div>
                            <div className="border-b border-slate-100 bg-blue-50 px-4 py-3">
                                <p className="text-xs font-semibold uppercase text-blue-600">
                                    Selected place
                                </p>

                                <p className="mt-1 text-sm font-medium text-slate-800">
                                    {selectedPlace.display_name}
                                </p>

                                <p className="mt-2 text-xs text-slate-500">
                                    Bus stops within 3 km
                                </p>
                            </div>

                            {loadingNearby ? (
                                <p className="p-4 text-sm text-slate-500">
                                    Finding nearby bus stops...
                                </p>
                            ) : nearbySuggestions.length > 0 ? (
                                nearbySuggestions.map((stop) => (
                                    <button
                                        type="button"
                                        key={stop.stop_id}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() =>
                                            handleNearbyStopSelect(stop)
                                        }
                                        className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-blue-50"
                                    >
                                        <Bus
                                            size={17}
                                            className="mt-0.5 shrink-0 text-green-600"
                                        />

                                        <span>
                                            <span className="block text-sm font-medium text-slate-800">
                                                {stop.stop_name}
                                            </span>

                                            <span className="text-xs text-slate-400">
                                                Stop ID: {stop.stop_id}
                                            </span>
                                        </span>
                                    </button>
                                ))
                            ) : (
                                <p className="p-4 text-sm text-slate-500">
                                    No bus stops found within 3 km.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Bus stop suggestions */}
                    {!selectedPlace && stopSuggestions.length > 0 && (
                        <div>
                            <div className="border-b border-slate-100 bg-slate-50 px-4 py-2">
                                <p className="text-xs font-semibold uppercase text-slate-500">
                                    Bus stops
                                </p>
                            </div>

                            {stopSuggestions.map((stop) => (
                                <button
                                    type="button"
                                    key={stop.stop_id}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleStopSelect(stop)}
                                    className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-blue-50"
                                >
                                    <Bus
                                        size={17}
                                        className="mt-0.5 shrink-0 text-blue-600"
                                    />

                                    <span>
                                        <span className="block text-sm font-medium text-slate-800">
                                            {stop.stop_name}
                                        </span>

                                        <span className="text-xs text-slate-400">
                                            Stop ID: {stop.stop_id}
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Place and address suggestions */}
                    {!selectedPlace && placeSuggestions.length > 0 && (
                        <div>
                            <div className="border-b border-slate-100 bg-slate-50 px-4 py-2">
                                <p className="text-xs font-semibold uppercase text-slate-500">
                                    Places and addresses
                                </p>
                            </div>

                            {placeSuggestions.map((place) => (
                                <button
                                    type="button"
                                    key={place.place_id}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handlePlaceSelect(place)}
                                    className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-blue-50"
                                >
                                    <MapPin
                                        size={17}
                                        className="mt-0.5 shrink-0 text-purple-600"
                                    />

                                    <span className="text-sm text-slate-700">
                                        {place.display_name}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}

                    {!selectedPlace &&
                        !loadingSuggestions &&
                        !hasSuggestions &&
                        value.trim().length >= 2 && (
                            <div className="p-4 text-sm text-slate-500">
                                No matching stops or places found.
                            </div>
                        )}
                </div>
            )}
        </div>
    );
}

// Display one journey recommendation.
function JourneyRecommendation({
    title,
    description,
    journey,
    distanceUnit,
    travelDate,
    onSave,
    saving,
}) {
    if (!journey) {
        return (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="font-semibold text-slate-800">{title}</h3>
                <p className="mt-2 text-sm text-slate-500">
                    No journey matching this recommendation was found.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="text-lg font-bold text-slate-800">
                        {title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        {description}
                    </p>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {journey.interchanges} changes
                </span>
            </div>

            {/* Journey summary */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-lg bg-blue-50 p-3">
                    <Clock size={18} className="mb-2 text-blue-600" />
                    <p className="text-xs text-slate-500">Duration</p>
                    <p className="mt-1 font-semibold text-slate-800">
                        {formatDuration(journey.estimatedDuration)}
                    </p>
                </div>

                <div className="rounded-lg bg-green-50 p-3">
                    <Route size={18} className="mb-2 text-green-600" />
                    <p className="text-xs text-slate-500">Distance</p>
                    <p className="mt-1 font-semibold text-slate-800">
                        {formatDistance(journey.totalDistance, distanceUnit)}
                    </p>
                </div>

                <div className="rounded-lg bg-purple-50 p-3">
                    <Repeat size={18} className="mb-2 text-purple-600" />
                    <p className="text-xs text-slate-500">Bus changes</p>
                    <p className="mt-1 font-semibold text-slate-800">
                        {journey.interchanges}
                    </p>
                </div>

                <div className="rounded-lg bg-amber-50 p-3">
                    <Bus size={18} className="mb-2 text-amber-600" />
                    <p className="text-xs text-slate-500">Buses used</p>
                    <p className="mt-1 font-semibold text-slate-800">
                        {journey.busesUsed}
                    </p>
                </div>
            </div>

            {/* Bus routes */}
            <div>
                <h4 className="mb-2 text-sm font-semibold text-slate-700">
                    Bus routes
                </h4>

                <div className="flex flex-wrap gap-2">
                    {journey.busRoutes?.length > 0 ? (
                        journey.busRoutes.map((bus, index) => (
                            <span
                                key={`${bus.routeId}-${index}`}
                                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700"
                            >
                                {bus.routeName}
                            </span>
                        ))
                    ) : (
                        <span className="text-sm text-slate-500">
                            Bus route details unavailable.
                        </span>
                    )}
                </div>
            </div>

            {/* Stops */}
            <div>
                <h4 className="mb-3 text-sm font-semibold text-slate-700">
                    Journey stops
                </h4>

                <div className="space-y-3">
                    {journey.stops?.map((stop, index) => (
                        <div
                            key={`${stop.stop_id}-${index}`}
                            className="flex items-start gap-3"
                        >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                                {index + 1}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="font-medium text-slate-700">
                                    {stop.stop_name}
                                </p>

                                {stop.route_short_name && (
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        Bus route: {stop.route_short_name}
                                    </p>
                                )}

                                {index === 0 && (
                                    <span className="text-xs text-green-600">
                                        Starting point
                                    </span>
                                )}

                                {index === journey.stops.length - 1 && (
                                    <span className="text-xs text-red-500">
                                        Destination
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="border-t border-slate-100 pt-3 text-sm text-slate-600">
                <p>
                    <strong>Travel date:</strong> {travelDate}
                </p>
                <p className="mt-1">
                    <strong>Total stops:</strong> {journey.totalStops}
                </p>
                <p className="mt-1">
                    <strong>Intermediate stops:</strong>{" "}
                    {journey.intermediateStops}
                </p>
            </div>

            <button
                type="button"
                onClick={() => onSave(journey)}
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
                <Bookmark size={17} />
                {saving ? "Saving..." : "Save This Journey"}
            </button>

            <div>
                <h4 className="mb-3 font-semibold text-slate-800">
                    Route map
                </h4>

                <div className="h-[350px] overflow-hidden rounded-xl">
                    <TransitMap journeyStops={journey.stops} />
                </div>
            </div>
        </div>
    );
}

// Main Journey Planner.
function JourneyPlanner() {
    const [source, setSource] = useState("");
    const [destination, setDestination] = useState("");

    const [transportMode, setTransportMode] = useState(
        () => getTransportMode(getSavedSettings().transport)
    );

    const [distanceUnit, setDistanceUnit] = useState(
        () => getSavedSettings().distanceUnit
    );

    const [travelDate, setTravelDate] = useState(getLocalDate());

    const [searched, setSearched] = useState(false);
    const [loading, setLoading] = useState(false);
    const [recommendations, setRecommendations] = useState(null);
    const [error, setError] = useState("");
    const [savingJourney, setSavingJourney] = useState(false);

    // Listen for settings updates.
    useEffect(() => {
        const handleSettingsUpdate = (event) => {
            const updatedSettings = event.detail;

            if (updatedSettings?.transport) {
                setTransportMode(
                    getTransportMode(updatedSettings.transport)
                );
            }

            if (updatedSettings?.distanceUnit) {
                setDistanceUnit(updatedSettings.distanceUnit);
            }

            setSearched(false);
            setRecommendations(null);
            setError("");
        };

        window.addEventListener(
            "transitiq-settings-updated",
            handleSettingsUpdate
        );

        return () => {
            window.removeEventListener(
                "transitiq-settings-updated",
                handleSettingsUpdate
            );
        };
    }, []);

    function clearResults() {
        setSearched(false);
        setRecommendations(null);
        setError("");
    }

    // Swap starting point and destination.
    function handleSwap() {
        setSource(destination);
        setDestination(source);
        clearResults();
    }

    // Save the selected recommendation.
    async function handleSaveJourney(journey) {
        const token = localStorage.getItem("transitiq_token");

        if (!token) {
            alert("Please login to save journeys.");
            return;
        }

        setSavingJourney(true);

        try {
            await saveJourney(
                {
                    source: journey.source,
                    destination: journey.destination,
                    transportMode,
                },
                token
            );

            alert("Journey saved successfully!");
        } catch (error) {
            console.error("Save journey failed:", error);

            alert(
                error.response?.data?.message ||
                "Unable to save journey. Please try again."
            );
        } finally {
            setSavingJourney(false);
        }
    }

    // Search for both recommendations.
    async function handleSearch(e) {
        e.preventDefault();

        if (!source.trim() || !destination.trim()) {
            setError("Please enter both locations.");
            return;
        }

        if (!travelDate || travelDate < getLocalDate()) {
            setError("Please select today or a future travel date.");
            return;
        }

        if (
            source.trim().toLowerCase() ===
            destination.trim().toLowerCase()
        ) {
            setError(
                "Starting point and destination cannot be the same."
            );
            return;
        }

        setLoading(true);
        setSearched(false);
        setRecommendations(null);
        setError("");

        try {
            const response = await planJourney(
                source.trim(),
                destination.trim(),
                transportMode,
                travelDate
            );

            if (response.success) {
                const results = response.data?.recommendations;

                if (
                    !results ||
                    (!results.minimumInterchanges &&
                        !results.fastestJourney)
                ) {
                    setError("No suitable bus journey was found.");
                    return;
                }

                setRecommendations(results);
                setSearched(true);

                // Save search history for logged-in users.
                const token = localStorage.getItem("transitiq_token");

                if (token) {
                    try {
                        await addHistory(
                            {
                                source: response.data.source,
                                destination: response.data.destination,
                                transportMode,
                            },
                            token
                        );
                    } catch (historyError) {
                        console.error(
                            "Unable to save journey history:",
                            historyError
                        );
                    }
                }
            } else {
                setError(response.message || "No journey found.");
            }
        } catch (err) {
            console.error("Journey search failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to connect to the backend. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    const hasAnyRecommendation =
        recommendations?.minimumInterchanges ||
        recommendations?.fastestJourney;

    return (
        <div className="space-y-8">
            {/* Page heading */}
            <div>
                <h1 className="text-3xl font-bold text-slate-800">
                    Journey Planner
                </h1>

                <p className="mt-2 text-slate-500">
                    Compare bus journeys by number of changes and estimated travel time.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Search form */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
                    <h2 className="mb-6 text-lg font-semibold text-slate-800">
                        Plan Your Journey
                    </h2>

                    <form onSubmit={handleSearch} className="space-y-5">
                        <StopAutocomplete
                            label="Starting Point"
                            value={source}
                            onChange={(value) => {
                                setSource(value);
                                clearResults();
                            }}
                            onSelect={(stop) => {
                                setSource(stop.stop_name);
                                clearResults();
                            }}
                            placeholder="Search starting bus stop or place"
                            iconColor="text-green-600"
                        />

                        <div className="flex justify-center">
                            <button
                                type="button"
                                onClick={handleSwap}
                                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100"
                                title="Swap locations"
                            >
                                <ArrowUpDown size={18} />
                            </button>
                        </div>

                        <StopAutocomplete
                            label="Destination"
                            value={destination}
                            onChange={(value) => {
                                setDestination(value);
                                clearResults();
                            }}
                            onSelect={(stop) => {
                                setDestination(stop.stop_name);
                                clearResults();
                            }}
                            placeholder="Search destination bus stop or place"
                            iconColor="text-red-500"
                        />

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-600">
                                Transport Mode
                            </label>

                            <select
                                value={transportMode}
                                onChange={(e) => {
                                    setTransportMode(e.target.value);
                                    clearResults();
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="any">Any Transport</option>
                                <option value="metro">Metro Only</option>
                                <option value="bus">Bus Only</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
                                <CalendarDays size={17} />
                                Travel Date
                            </label>

                            <input
                                type="date"
                                value={travelDate}
                                min={getLocalDate()}
                                onChange={(e) => {
                                    setTravelDate(e.target.value);
                                    clearResults();
                                }}
                                required
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                            />

                            <p className="mt-2 text-xs text-slate-400">
                                Select today or a future date.
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Search size={18} />
                            {loading ? "Searching..." : "Search Routes"}
                        </button>
                    </form>
                </div>

                {/* Results area */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold text-slate-800">
                            Journey Recommendations
                        </h2>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
                            Maximum 3 bus changes
                        </span>
                    </div>

                    {loading ? (
                        <div className="flex min-h-72 items-center justify-center text-blue-600">
                            Searching for suitable bus journeys...
                        </div>
                    ) : error ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                            <p className="font-semibold text-red-700">
                                Journey search failed
                            </p>

                            <p className="mt-2 text-sm text-red-600">
                                {error}
                            </p>
                        </div>
                    ) : !searched ? (
                        <div className="flex min-h-72 flex-col items-center justify-center text-center">
                            <div className="mb-4 rounded-full bg-blue-50 p-5">
                                <Bus size={34} className="text-blue-600" />
                            </div>

                            <h3 className="font-semibold text-slate-700">
                                Compare your journey options
                            </h3>

                            <p className="mt-2 max-w-sm text-sm text-slate-500">
                                Enter your starting point and destination to
                                compare the route with fewer bus changes and
                                the route with the shortest estimated travel time.
                            </p>
                        </div>
                    ) : hasAnyRecommendation ? (
                        <div className="space-y-5">
                            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                                <p className="font-semibold text-green-800">
                                    Journey recommendations found!
                                </p>
                                <p className="mt-1 text-sm text-green-700">
                                    Both options follow the maximum limit of
                                    3 bus changes.
                                </p>
                            </div>

                            <JourneyRecommendation
                                title="Minimum Interchanges"
                                description="Prioritizes fewer bus changes, then estimated travel time."
                                journey={recommendations.minimumInterchanges}
                                distanceUnit={distanceUnit}
                                travelDate={travelDate}
                                onSave={handleSaveJourney}
                                saving={savingJourney}
                            />

                            <JourneyRecommendation
                                title="Fastest Journey"
                                description="Prioritizes lower estimated travel time, then fewer bus changes."
                                journey={recommendations.fastestJourney}
                                distanceUnit={distanceUnit}
                                travelDate={travelDate}
                                onSave={handleSaveJourney}
                                saving={savingJourney}
                            />
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Important information */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-800">
                    Journey estimate notice
                </p>
                <p className="mt-1 text-sm text-amber-700">
                    Recommendations use the imported Delhi bus GTFS data.
                    Estimated duration currently adds bus travel times and
                    does not include waiting time between buses. Actual
                    connections and journey times may differ.
                </p>
            </div>

            {/* Transport features */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <Bus className="mb-3 text-blue-600" size={24} />
                    <h3 className="font-semibold text-slate-800">
                        Bus Routes
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Explore bus connectivity across Delhi.
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <Train className="mb-3 text-purple-600" size={24} />
                    <h3 className="font-semibold text-slate-800">
                        Metro Routes
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Metro journey planning is not available yet.
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <ArrowRight className="mb-3 text-green-600" size={24} />
                    <h3 className="font-semibold text-slate-800">
                        Optimized Journey
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Compare routes with fewer changes or less estimated time.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default JourneyPlanner;