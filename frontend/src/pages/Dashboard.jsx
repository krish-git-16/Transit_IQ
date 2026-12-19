
import { useEffect, useState } from "react";
import {
    BusFront,
    MapPin,
    Route,
    Clock,
} from "lucide-react";

import JourneySearch from "../components/JourneySearch";
import TransitMap from "../components/TransitMap";
import StatCard from "../components/StatCard";
import API from "../services/api";

function Dashboard() {
    const [stats, setStats] = useState({
        routes: 0,
        stops: 0,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                setError("");

                const [routesResponse, stopsResponse] = await Promise.all([
                    API.get("/routes", {
                        params: { page: 1, limit: 1 },
                    }),
                    API.get("/stops", {
                        params: { page: 1, limit: 1 },
                    }),
                ]);

                setStats({
                    routes: routesResponse.data.pagination.total,
                    stops: stopsResponse.data.pagination.total,
                });
            } catch (err) {
                console.error("Dashboard data error:", err);
                setError("Unable to load transport statistics.");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    return (
        <div className="space-y-6">
            {/* Welcome */}
            <section>
                <h1 className="text-2xl font-bold text-slate-800">
                    Welcome to TransitIQ
                </h1>

                <p className="mt-1 text-slate-500">
                    Plan smarter journeys across Delhi.
                </p>
            </section>

            {/* Statistics */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Available Routes"
                    value={loading ? "..." : stats.routes.toLocaleString("en-IN")}
                    description="Routes from Delhi GTFS dataset"
                    icon={Route}
                    color="bg-blue-50 text-blue-600"
                />

                <StatCard
                    title="Bus Stops"
                    value={loading ? "..." : stats.stops.toLocaleString("en-IN")}
                    description="Stops from Delhi GTFS dataset"
                    icon={MapPin}
                    color="bg-green-50 text-green-600"
                />

                <StatCard
                    title="Active Vehicles"
                    value="--"
                    description="Live GPS feed not connected"
                    icon={BusFront}
                    color="bg-purple-50 text-purple-600"
                />

                <StatCard
                    title="Average Journey"
                    value="--"
                    description="Journey analytics unavailable"
                    icon={Clock}
                    color="bg-orange-50 text-orange-600"
                />
            </section>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                    {error}
                </div>
            )}

            {/* Journey Search and Map */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div>
                    <JourneySearch />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
                    <div className="mb-4">
                        <h3 className="font-semibold text-slate-800">
                            Transport Network
                        </h3>

                        <p className="text-xs text-slate-500">
                            Illustrative map locations
                        </p>
                    </div>

                    <TransitMap />
                </div>
            </section>
        </div>
    );
}

export default Dashboard;
