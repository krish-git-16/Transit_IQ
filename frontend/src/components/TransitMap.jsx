
import { useEffect, useMemo } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    Polyline,
    Popup,
    CircleMarker,
    useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default Leaflet marker icons in Vite.
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Demo locations used when no journey or nearby stops are provided.
const demoStops = [
    {
        stop_id: "demo-1",
        stop_name: "Rajiv Chowk",
        stop_lat: 28.6328,
        stop_lon: 77.2197,
    },
    {
        stop_id: "demo-2",
        stop_name: "New Delhi",
        stop_lat: 28.6431,
        stop_lon: 77.2197,
    },
    {
        stop_id: "demo-3",
        stop_name: "Chandni Chowk",
        stop_lat: 28.6506,
        stop_lon: 77.2303,
    },
];

// Automatically adjust the map to show all markers.
function FitMapBounds({ positions }) {
    const map = useMap();

    useEffect(() => {
        if (positions.length === 1) {
            map.setView(positions[0], 14);
        } else if (positions.length > 1) {
            map.fitBounds(positions, {
                padding: [40, 40],
                maxZoom: 15,
            });
        }
    }, [map, positions]);

    return null;
}

function TransitMap({
    journeyStops = null,
    nearbyStops = null,
    vehicles = [],
}) {
    const isJourneyMap =
        Array.isArray(journeyStops) && journeyStops.length > 0;

    const isNearbyMap =
        Array.isArray(nearbyStops) && nearbyStops.length > 0;

    // Use actual coordinates from the backend.
    const stops = useMemo(() => {
        const selectedStops = isJourneyMap
            ? journeyStops
            : isNearbyMap
                ? nearbyStops
                : demoStops;

        return selectedStops
            .map((stop, index) => ({
                ...stop,
                stop_id: stop.stop_id ?? `stop-${index}`,
                stop_name: stop.stop_name ?? "Bus Stop",
                stop_lat: Number(stop.stop_lat),
                stop_lon: Number(stop.stop_lon),
            }))
            .filter(
                (stop) =>
                    Number.isFinite(stop.stop_lat) &&
                    Number.isFinite(stop.stop_lon) &&
                    Math.abs(stop.stop_lat) <= 90 &&
                    Math.abs(stop.stop_lon) <= 180
            );
    }, [journeyStops, nearbyStops, isJourneyMap, isNearbyMap]);

    const positions = useMemo(
        () =>
            stops.map((stop) => [
                stop.stop_lat,
                stop.stop_lon,
            ]),
        [stops]
    );

    const defaultCenter = [28.6139, 77.209];

    if (stops.length === 0) {
        return (
            <div className="h-full min-h-[300px] flex items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                No location data available.
            </div>
        );
    }

    return (
        <div className="w-full h-full min-h-[300px] overflow-hidden rounded-xl">
            <MapContainer
                center={positions[0] || defaultCenter}
                zoom={12}
                scrollWheelZoom={true}
                className="w-full h-full min-h-[300px] z-0"
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <FitMapBounds positions={positions} />

                {stops.map((stop, index) => (
                    <Marker
                        key={`${stop.stop_id}-${index}`}
                        position={[
                            stop.stop_lat,
                            stop.stop_lon,
                        ]}
                    >
                        <Popup>
                            <div>
                                <strong>{stop.stop_name}</strong>

                                {isJourneyMap && (
                                    <p className="text-sm mt-1">
                                        {index === 0
                                            ? "Starting point"
                                            : index === stops.length - 1
                                                ? "Destination"
                                                : "Intermediate stop"}
                                    </p>
                                )}

                                {stop.route_short_name && (
                                    <p className="text-sm mt-1">
                                        Bus: {stop.route_short_name}
                                    </p>
                                )}
                            </div>
                        </Popup>
                    </Marker>
                ))}

                {vehicles.map((vehicle) => (
                    <CircleMarker
                        key={vehicle.id}
                        center={[vehicle.latitude, vehicle.longitude]}
                        radius={7}
                        pathOptions={{
                            color: "#ffffff",
                            weight: 2,
                            fillColor: "#16a34a",
                            fillOpacity: 1,
                        }}
                    >
                        <Popup>
                            <div>
                                <strong>Live Bus</strong>
                                <p className="text-sm mt-1">
                                    Vehicle ID: {vehicle.vehicleId}
                                </p>
                                <p className="text-sm">
                                    Route Number: {vehicle.routeNumber || "Not available"}
                                </p>                                
                                {vehicle.speed !== null && (
                                    <p className="text-sm">
                                        Speed: {(vehicle.speed * 3.6).toFixed(1)} km/h
                                    </p>
                                )}
                            </div>
                        </Popup>
                    </CircleMarker>
                ))}
                {isJourneyMap && positions.length > 1 && (
                    <Polyline
                        positions={positions}
                        pathOptions={{
                            color: "#2563eb",
                            weight: 5,
                            opacity: 0.8,
                        }}
                    />
                )}
            </MapContainer>
        </div>
    );
}

export default TransitMap;
