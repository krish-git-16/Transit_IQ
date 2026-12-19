
import { useState, useEffect } from "react";
import {
    MapPin,
    Search,
    Bus,
    Train,
    Navigation,
    LocateFixed,
    Clock,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { getStops, getNearbyStops } from "../services/api";
import TransitMap from "../components/TransitMap";

// Convert distance according to the saved preference
function getDistanceText(distanceKm, unit) {
    const distance = Number(distanceKm);

    if (!Number.isFinite(distance)) return "--";

    if (unit === "Miles") {
        return `${(distance * 0.621371).toFixed(2)} miles`;
    }

    return `${distance.toFixed(2)} km`;
}

function NearbyStops() {
    const [location, setLocation] = useState("DTU, Delhi");
    const [searched, setSearched] = useState(false);
    const [stops, setStops] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [nearbyMode, setNearbyMode] = useState(false);

    // Load saved distance preference
    const [distanceUnit, setDistanceUnit] = useState(() => {
        try {
            const settings = JSON.parse(
                localStorage.getItem("transitiq_settings")
            );

            return settings?.distanceUnit || "Kilometers";
        } catch {
            return "Kilometers";
        }
    });

    // Listen for Settings updates
    useEffect(() => {
        const handleSettingsUpdate = (event) => {
            const updatedSettings = event.detail;

            if (updatedSettings?.distanceUnit) {
                setDistanceUnit(updatedSettings.distanceUnit);
            }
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

    // Search stops by name or area
    const handleSearch = async (e, requestedPage = 1) => {
        if (e) e.preventDefault();

        if (!location.trim()) return;

        try {
            setLoading(true);
            setError("");
            setNearbyMode(false);

            const response = await getStops(
                location.trim(),
                requestedPage,
                20
            );

            if (response.success) {
                setStops(response.data || []);
                setPage(response.pagination.page);
                setTotalPages(response.pagination.totalPages);
                setTotal(response.pagination.total);
                setSearched(true);
            } else {
                setError("Unable to retrieve transport stops.");
                setStops([]);
            }
        } catch (err) {
            console.error("Nearby stops error:", err);

            setError(
                "Unable to fetch stops. Please check your backend connection."
            );

            setStops([]);
        } finally {
            setLoading(false);
        }
    };

    // Find stops using the browser's current GPS location
    const handleUseMyLocation = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser.");
            return;
        }

        setLoading(true);
        setError("");
        setNearbyMode(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;

                    const response = await getNearbyStops(
                        latitude,
                        longitude,
                        3
                    );

                    if (response.success) {
                        setStops(response.data || []);
                        setTotal(response.count || 0);
                        setPage(1);
                        setTotalPages(1);
                        setLocation("Your current location");
                        setSearched(true);
                    } else {
                        setError("Unable to find nearby transport stops.");
                        setStops([]);
                    }
                } catch (err) {
                    console.error("GPS nearby stops error:", err);

                    setError(
                        "Unable to retrieve nearby stops. Please check your backend connection."
                    );

                    setStops([]);
                } finally {
                    setLoading(false);
                }
            },
            (geoError) => {
                let message = "Unable to access your location.";

                if (geoError.code === 1) {
                    message =
                        "Location permission denied. Please allow location access in your browser.";
                } else if (geoError.code === 2) {
                    message = "Your current location is unavailable.";
                } else if (geoError.code === 3) {
                    message = "Location request timed out. Please try again.";
                }

                setError(message);
                setNearbyMode(false);
                setLoading(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0,
            }
        );
    };

    const changePage = (newPage) => {
        handleSearch(null, newPage);
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-slate-800">
                    Nearby Stops
                </h1>

                <p className="mt-2 text-slate-500">
                    Discover bus stops and metro stations near your location.
                </p>
            </div>

            {/* Search Section */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-semibold text-slate-800">
                    Find Transport Stops
                </h2>

                <form
                    onSubmit={(e) => {
                        setPage(1);
                        handleSearch(e, 1);
                    }}
                    className="flex flex-col gap-4 md:flex-row"
                >
                    <div className="flex flex-1 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                        <MapPin
                            size={20}
                            className="shrink-0 text-green-600"
                        />

                        <input
                            value={location}
                            onChange={(e) => {
                                setLocation(e.target.value);
                                setSearched(false);
                            }}
                            placeholder="Enter a stop name or area"
                            className="w-full bg-transparent text-sm outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                        <Search size={18} />
                        Search Stops
                    </button>

                    <button
                        type="button"
                        onClick={handleUseMyLocation}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-medium text-white transition hover:bg-green-700 disabled:opacity-60"
                    >
                        <LocateFixed size={18} />
                        {loading && nearbyMode
                            ? "Locating..."
                            : "Use My Location"}
                    </button>
                </form>

                <p className="mt-3 text-xs text-slate-400">
                    Search by stop name or use GPS to find stops within 3 km
                    of your current location.
                </p>
            </div>

            {/* Transport Categories */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="rounded-xl bg-blue-50 p-4">
                        <Bus size={28} className="text-blue-600" />
                    </div>

                    <div>
                        <h3 className="font-semibold text-slate-800">
                            Bus Stops
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Discover bus boarding points.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="rounded-xl bg-purple-50 p-4">
                        <Train size={28} className="text-purple-600" />
                    </div>

                    <div>
                        <h3 className="font-semibold text-slate-800">
                            Metro Stations
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Find metro stations.
                        </p>
                    </div>
                </div>
            </div>

            {/* Results */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                {/* Stops List and Map */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800">
                                Transport Stops
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                {searched
                                    ? nearbyMode
                                        ? `${total} stops within ${getDistanceText(
                                              3,
                                              distanceUnit
                                          )} of your location`
                                        : `Search results for: ${location} (${total} stops)`
                                    : "Search to discover transport stops"}
                            </p>
                        </div>

                        <MapPin className="text-blue-600" size={22} />
                    </div>

                    {loading ? (
                        <div className="flex min-h-[320px] items-center justify-center text-slate-500">
                            Loading transport stops...
                        </div>
                    ) : error ? (
                        <div className="flex min-h-[320px] items-center justify-center text-center text-red-600">
                            {error}
                        </div>
                    ) : stops.length > 0 ? (
                        <div className="space-y-3">
                            {/* Actual Stops Map */}
                            <div className="mb-5">
                                <h3 className="mb-3 font-semibold text-slate-800">
                                    Stops on Map
                                </h3>

                                <TransitMap nearbyStops={stops} />
                            </div>

                            {/* Stop Cards */}
                            {stops.map((stop) => (
                                <div
                                    key={stop.stop_id}
                                    className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200"
                                >
                                    <div className="rounded-lg bg-blue-50 p-3">
                                        <Bus
                                            size={20}
                                            className="text-blue-600"
                                        />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h3 className="font-medium text-slate-800">
                                            {stop.stop_name}
                                        </h3>

                                        <p className="mt-1 text-xs text-slate-400">
                                            Stop ID: {stop.stop_id}
                                        </p>

                                        {stop.stop_lat != null &&
                                            stop.stop_lon != null && (
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Coordinates: {stop.stop_lat},{" "}
                                                    {stop.stop_lon}
                                                </p>
                                            )}

                                        {stop.distance != null && (
                                            <p className="mt-1 text-xs font-medium text-green-600">
                                                Distance:{" "}
                                                {getDistanceText(
                                                    stop.distance,
                                                    distanceUnit
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {/* Pagination - only for normal search */}
                            {!nearbyMode && (
                                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                                    <button
                                        onClick={() => changePage(page - 1)}
                                        disabled={page <= 1 || loading}
                                        className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm text-slate-600 disabled:opacity-40"
                                    >
                                        <ChevronLeft size={16} />
                                        Previous
                                    </button>

                                    <span className="text-sm text-slate-500">
                                        Page {page} of {totalPages}
                                    </span>

                                    <button
                                        onClick={() => changePage(page + 1)}
                                        disabled={
                                            page >= totalPages || loading
                                        }
                                        className="flex items-center gap-1 rounded-lg border px-3 py-2 text-sm text-slate-600 disabled:opacity-40"
                                    >
                                        Next
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                            <div className="mb-4 rounded-full bg-blue-100 p-5">
                                <Navigation
                                    size={32}
                                    className="text-blue-600"
                                />
                            </div>

                            <h3 className="font-semibold text-slate-700">
                                {searched
                                    ? "No stops found"
                                    : "Search for transport stops"}
                            </h3>

                            <p className="mt-2 max-w-md text-sm text-slate-500">
                                {searched
                                    ? nearbyMode
                                        ? `No stops were found within ${getDistanceText(
                                              3,
                                              distanceUnit
                                          )}. Try a larger search radius or another location.`
                                        : "No matching stops were found. Try another stop name or area."
                                    : "Enter a location or use GPS to find bus stops from the Delhi transport database."}
                            </p>
                        </div>
                    )}
                </div>

                {/* Search Information */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-800">
                        Search Information
                    </h2>

                    <div className="mt-6 space-y-5">
                        <div className="flex items-start gap-3">
                            <LocateFixed
                                className="mt-1 text-green-600"
                                size={20}
                            />

                            <div>
                                <h3 className="text-sm font-medium text-slate-700">
                                    Location
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                    {nearbyMode
                                        ? "Using your device's current GPS coordinates."
                                        : "Search stops by name or area, or use your current location."}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <Bus
                                className="mt-1 text-blue-600"
                                size={20}
                            />

                            <div>
                                <h3 className="text-sm font-medium text-slate-700">
                                    Transport Type
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                    Bus stops and metro stations.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <Clock
                                className="mt-1 text-orange-600"
                                size={20}
                            />

                            <div>
                                <h3 className="text-sm font-medium text-slate-700">
                                    Stop Information
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                    Stop names, IDs, coordinates and GPS distances
                                    are retrieved from MySQL.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default NearbyStops;
