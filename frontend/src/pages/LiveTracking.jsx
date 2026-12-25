
import { useState, useEffect } from "react";
import {
    Bus,
    Train,
    MapPin,
    Radio,
    Clock,
    RefreshCw,
    WifiOff,
    Navigation,
    LocateFixed,
    AlertCircle,
} from "lucide-react";
import { getNearbyStops, getLiveVehicles } from "../services/api";
import TransitMap from "../components/TransitMap";

function LiveTracking() {
    const [location, setLocation] = useState(null);
    const [nearbyStops, setNearbyStops] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);
    const [vehicles, setVehicles] = useState([]);
    const [vehicleLoading, setVehicleLoading] = useState(true);
    const [vehicleError, setVehicleError] = useState("");
    const [vehicleLastUpdated, setVehicleLastUpdated] = useState(null);

    useEffect(() => {
        let isMounted = true;

        const fetchVehicles = async () => {
            try {
                const data = await getLiveVehicles();

                if (!isMounted) return;

                setVehicles(data.vehicles || []);
                setVehicleError("");
                setVehicleLastUpdated(new Date());
            } catch (error) {
                if (!isMounted) return;

                console.error("Live vehicle error:", error);

                setVehicleError(
                    error.response?.data?.message ||
                    "Unable to fetch live bus positions."
                );
            } finally {
                if (isMounted) {
                    setVehicleLoading(false);
                }
            }
        };

        fetchVehicles();

        const intervalId = setInterval(fetchVehicles, 30000);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, []);
    const handleLocation = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser.");
            return;
        }

        setLoading(true);
        setError("");

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;

                setLocation({ latitude, longitude });

                try {
                    const response = await getNearbyStops(
                        latitude,
                        longitude,
                        3
                    );

                    const stops = response.data || response.stops || [];

                    setNearbyStops(stops);
                    setLastUpdated(new Date());
                } catch (err) {
                    console.error("Nearby stops error:", err);
                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch nearby stops."
                    );
                } finally {
                    setLoading(false);
                }
            },
            (geoError) => {
                const messages = {
                    1: "Location permission denied. Please allow location access.",
                    2: "Your current location is unavailable.",
                    3: "Location request timed out. Please try again.",
                };

                setError(
                    messages[geoError.code] ||
                    "Unable to access your current location."
                );
                setLoading(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0,
            }
        );
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">
                        Live Tracking
                    </h1>
                    <p className="mt-2 text-slate-500">
                        Find your current location and nearby bus stops.
                    </p>
                </div>

                <div className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm ${vehicleError
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-green-200 bg-green-50 text-green-700"
                    }`}>
                    <Radio size={17} />
                    {vehicleLoading
                        ? "Connecting to live feed..."
                        : vehicleError
                            ? "Vehicle feed unavailable"
                            : "Live vehicle feed connected"}
                </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        title: "Active Buses",
                        value: vehicleLoading ? "--" : vehicles.length,
                        icon: Bus,
                        color: "text-blue-600",
                        bg: "bg-blue-50",
                    },
                    {
                        title: "Active Metro Trains",
                        value: "--",
                        icon: Train,
                        color: "text-purple-600",
                        bg: "bg-purple-50",
                    },
                    {
                        title: "Nearby Bus Stops",
                        value: location ? nearbyStops.length : "--",
                        icon: Navigation,
                        color: "text-green-600",
                        bg: "bg-green-50",
                    },
                    {
                        title: "Last Updated",
                        value: vehicleLastUpdated
                            ? vehicleLastUpdated.toLocaleTimeString()
                            : "--",
                        icon: Clock,
                        color: "text-orange-600",
                        bg: "bg-orange-50",
                    },
                ].map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.title}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-slate-500">
                                    {item.title}
                                </p>
                                <div className={`rounded-lg p-3 ${item.bg}`}>
                                    <Icon size={21} className={item.color} />
                                </div>
                            </div>

                            <h2 className="mt-4 text-2xl font-bold text-slate-800">
                                {item.value}
                            </h2>

                            <p className="mt-1 text-xs text-slate-400">
                                {item.title === "Nearby Bus Stops"
                                    ? "Within 3 km"
                                    : "Live vehicle data unavailable"}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Map and Nearby Stops */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
                    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-800">
                                Your Location
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Find bus stops around your current position.
                            </p>
                        </div>

                        <button
                            onClick={handleLocation}
                            disabled={loading}
                            className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
                        >
                            {loading ? (
                                <RefreshCw size={16} className="animate-spin" />
                            ) : (
                                <LocateFixed size={16} />
                            )}
                            {loading ? "Locating..." : "Use My Location"}
                        </button>
                    </div>

                    {location ? (
                        <div className="space-y-3">
                            <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                                <strong>Latitude:</strong>{" "}
                                {location.latitude.toFixed(6)}
                                <br />
                                <strong>Longitude:</strong>{" "}
                                {location.longitude.toFixed(6)}
                            </div>

                            <div className="rounded-xl border border-slate-200 p-4">
                                <p className="font-medium text-slate-700">
                                    Location detected successfully
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                    {nearbyStops.length} nearby bus stops found
                                    within 3 km.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 text-center">
                            <div className="mb-4 rounded-full bg-blue-100 p-5">
                                <MapPin size={34} className="text-blue-600" />
                            </div>
                            <h3 className="font-semibold text-slate-700">
                                Location not detected
                            </h3>
                            <p className="mt-2 max-w-md text-sm text-slate-500">
                                Click Use My Location to find nearby bus stops.
                            </p>
                        </div>
                    )}

                    {error && (
                        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                            {error}
                        </div>
                    )}

                    {location && nearbyStops.length > 0 && (
                        <div className="mt-4">
                            <p className="mb-2 text-sm font-medium text-slate-700">
                                Nearby stop map
                            </p>
                            <TransitMap
                                key={`${location.latitude}-${location.longitude}`}
                                journeyStops={[
                                    {
                                        stop_id: "current-location",
                                        stop_name: "Your Location",
                                        stop_lat: location.latitude,
                                        stop_lon: location.longitude,
                                    },
                                    ...nearbyStops,
                                ]}
                                vehicles={vehicles}
                            />
                        </div>
                    )}
                </div>

                {/* Nearby Stops */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-5">
                        <h2 className="text-lg font-semibold text-slate-800">
                            Nearby Bus Stops
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Stops within 3 km of your location.
                        </p>
                    </div>

                    {!location ? (
                        <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                            <Bus size={30} className="mb-4 text-slate-400" />
                            <p className="font-medium text-slate-700">
                                Location required
                            </p>
                            <p className="mt-2 text-sm text-slate-500">
                                Detect your location to see nearby stops.
                            </p>
                        </div>
                    ) : nearbyStops.length === 0 ? (
                        <div className="flex min-h-[250px] flex-col items-center justify-center text-center">
                            <MapPin size={30} className="mb-4 text-slate-400" />
                            <p className="font-medium text-slate-700">
                                No nearby stops found
                            </p>
                            <p className="mt-2 text-sm text-slate-500">
                                There may be no stops in the imported dataset
                                near your location.
                            </p>
                        </div>
                    ) : (
                        <div className="max-h-[400px] space-y-3 overflow-y-auto">
                            {nearbyStops.map((stop) => (
                                <div
                                    key={stop.stop_id}
                                    className="rounded-lg border border-slate-200 p-3"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="rounded-lg bg-blue-50 p-2">
                                            <Bus
                                                size={18}
                                                className="text-blue-600"
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-medium text-slate-700">
                                                {stop.stop_name}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {Number(stop.distance).toFixed(2)} km away
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Information */}
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
                <div className="flex items-start gap-3">
                    <Radio size={21} className="mt-1 shrink-0 text-blue-600" />
                    <div>
                        <h3 className="font-semibold text-blue-900">
                            About Live Vehicle Tracking
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-blue-800">
                            Your GPS location and nearby bus stops are
                            available using browser location and static GTFS
                            data. Actual bus and metro positions require a
                            real-time vehicle GPS feed, which is not currently
                            connected.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LiveTracking;
