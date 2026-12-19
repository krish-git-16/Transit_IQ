
import { useCallback, useEffect, useState } from "react";
import {
    History as HistoryIcon,
    MapPin,
    ArrowRight,
    Clock,
    Trash2,
    Bus,
    Train,
    Search,
    RefreshCw,
} from "lucide-react";

import {
    getHistory,
    deleteHistory,
    clearHistory as clearHistoryAPI,
} from "../services/api";

function History() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshing, setRefreshing] = useState(false);

    const token = localStorage.getItem("transitiq_token");

    const fetchHistory = useCallback(async (showLoader = true) => {
        if (!token) {
            setError("Please login to view your journey history.");
            setLoading(false);
            return;
        }

        try {
            if (showLoader) setLoading(true);
            setError("");

            const response = await getHistory(token);
            setHistory(response.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load journey history."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [token]);

    useEffect(() => {
        fetchHistory();
    }, [fetchHistory]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchHistory(false);
    };

    const handleClearHistory = async () => {
        if (!token || history.length === 0) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete your entire journey history?"
        );

        if (!confirmed) return;

        try {
            setError("");
            await clearHistoryAPI(token);
            setHistory([]);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to clear history."
            );
        }
    };

    const handleDeleteEntry = async (id) => {
        if (!token) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this journey entry?"
        );

        if (!confirmed) return;

        try {
            setError("");
            await deleteHistory(id, token);

            setHistory((prev) =>
                prev.filter((item) => item.history_id !== id)
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete history entry."
            );
        }
    };

    const formatDate = (date) => {
        if (!date) return "Unknown date";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Unknown date";
        }

        return parsedDate.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">
                        Journey History
                    </h1>
                    <p className="mt-2 text-slate-500">
                        Review your previously searched journeys.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={handleRefresh}
                        disabled={refreshing || loading}
                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>

                    {history.length > 0 && (
                        <button
                            onClick={handleClearHistory}
                            className="flex items-center justify-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
                        >
                            <Trash2 size={17} />
                            Clear History
                        </button>
                    )}
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
                    {error}
                    {!token && (
                        <a
                            href="/login"
                            className="ml-2 font-semibold underline"
                        >
                            Login
                        </a>
                    )}
                </div>
            )}

            {/* Summary */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">
                                Total Searches
                            </p>
                            <h2 className="mt-2 text-2xl font-bold text-slate-800">
                                {history.length}
                            </h2>
                        </div>
                        <div className="rounded-xl bg-blue-50 p-4">
                            <Search size={25} className="text-blue-600" />
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-slate-500">
                                Recent Activity
                            </p>
                            <h2 className="mt-2 text-lg font-bold text-slate-800">
                                {history.length > 0
                                    ? "Available"
                                    : "No activity"}
                            </h2>
                        </div>
                        <div className="rounded-xl bg-purple-50 p-4">
                            <HistoryIcon
                                size={25}
                                className="text-purple-600"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* History List */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-800">
                        Recent Journeys
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Your previously searched routes will appear here.
                    </p>
                </div>

                {loading ? (
                    <div className="py-12 text-center text-slate-500">
                        Loading journey history...
                    </div>
                ) : history.length === 0 ? (
                    <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
                        <div className="mb-4 rounded-full bg-blue-50 p-5">
                            <HistoryIcon
                                size={34}
                                className="text-blue-600"
                            />
                        </div>

                        <h3 className="text-lg font-semibold text-slate-700">
                            No journey history yet
                        </h3>

                        <p className="mt-2 max-w-sm text-sm text-slate-500">
                            Your journey searches will appear here once you
                            start planning journeys.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {history.map((item) => (
                            <div
                                key={item.history_id}
                                className="rounded-xl border border-slate-200 p-5 transition hover:border-blue-200"
                            >
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-blue-600">
                                        {item.transport_mode === "metro" ? (
                                            <Train size={18} />
                                        ) : (
                                            <Bus size={18} />
                                        )}

                                        {item.transport_mode === "any"
                                            ? "Any Transport"
                                            : item.transport_mode === "metro"
                                                ? "Metro Only"
                                                : item.transport_mode === "bus"
                                                    ? "Bus Only"
                                                    : "Public Transport"}
                                    </div>

                                    <button
                                        onClick={() =>
                                            handleDeleteEntry(item.history_id)
                                        }
                                        className="self-end rounded-lg p-2 text-red-500 hover:bg-red-50 sm:self-auto"
                                        aria-label="Delete history entry"
                                        title="Delete entry"
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>

                                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                                    <div className="flex flex-1 items-center gap-3">
                                        <MapPin
                                            size={19}
                                            className="shrink-0 text-green-600"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs text-slate-400">
                                                From
                                            </p>
                                            <p className="truncate font-medium text-slate-800">
                                                {item.source}
                                            </p>
                                        </div>
                                    </div>

                                    <ArrowRight
                                        size={20}
                                        className="hidden text-slate-400 sm:block"
                                    />

                                    <div className="flex flex-1 items-center gap-3">
                                        <MapPin
                                            size={19}
                                            className="shrink-0 text-red-500"
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs text-slate-400">
                                                To
                                            </p>
                                            <p className="truncate font-medium text-slate-800">
                                                {item.destination}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
                                    <span className="flex items-center gap-2 text-slate-400">
                                        <Clock size={14} />
                                        {formatDate(item.searched_at)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default History;
