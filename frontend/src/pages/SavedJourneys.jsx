
import { useEffect, useState } from "react";
import {
  Bookmark,
  MapPin,
  ArrowRight,
  Trash2,
  Plus,
  Bus,
  Train,
  Clock,
  X,
} from "lucide-react";

import {
  getSavedJourneys,
  saveJourney,
  deleteSavedJourney,
} from "../services/api";

function SavedJourneys() {
  const [journeys, setJourneys] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [transport, setTransport] = useState("any");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("transitiq_token");

  // Fetch saved journeys from MySQL
  const fetchJourneys = async () => {
    if (!token) {
      setError("Please login to view your saved journeys.");
      setLoading(false);
      return;
    }

    try {
      setError("");
      const response = await getSavedJourneys(token);
      setJourneys(response.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load saved journeys."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJourneys();
  }, []);

  // Save journey to MySQL
  const handleSave = async (e) => {
    e.preventDefault();

    if (!source.trim() || !destination.trim()) return;

    if (!token) {
      setError("Please login to save journeys.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await saveJourney(
        {
          source: source.trim(),
          destination: destination.trim(),
          transportMode: transport,
        },
        token
      );

      await fetchJourneys();

      setSource("");
      setDestination("");
      setTransport("any");
      setShowForm(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save journey."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete journey from MySQL
  const handleDelete = async (id) => {
    if (!token) {
      setError("Please login to delete journeys.");
      return;
    }

    try {
      setError("");

      await deleteSavedJourney(id, token);

      setJourneys((prev) =>
        prev.filter((journey) => journey.journey_id !== id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete journey."
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Saved Journeys
          </h1>
          <p className="mt-2 text-slate-500">
            Keep your frequently used journeys in one place.
          </p>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
        >
          <Plus size={19} />
          Save Journey
        </button>
      </div>

      {/* Error Message */}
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
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-blue-50 p-4">
            <Bookmark size={28} className="text-blue-600" />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Total Saved Journeys
            </p>
            <h2 className="mt-1 text-2xl font-bold text-slate-800">
              {journeys.length}
            </h2>
          </div>
        </div>
      </div>

      {/* Add Journey Form */}
      {showForm && (
        <div className="rounded-xl border border-blue-100 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              Add a Journey
            </h2>

            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Starting Point
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                  <MapPin size={19} className="text-green-600" />
                  <input
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    placeholder="Enter starting point"
                    className="w-full bg-transparent text-sm outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Destination
                </label>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
                  <MapPin size={19} className="text-red-500" />
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Enter destination"
                    className="w-full bg-transparent text-sm outline-none"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Preferred Transport
              </label>

              <select
                value={transport}
                onChange={(e) => setTransport(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none md:w-1/2"
              >
                <option value="any">Any Transport</option>
                <option value="metro">Metro Only</option>
                <option value="bus">Bus Only</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Journey"}
            </button>
          </form>
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading saved journeys...
        </div>
      ) : journeys.length === 0 ? (
        /* Empty State */
        <div className="flex min-h-[350px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <div className="mb-4 rounded-full bg-blue-50 p-5">
            <Bookmark size={34} className="text-blue-600" />
          </div>

          <h2 className="text-lg font-semibold text-slate-700">
            No saved journeys yet
          </h2>

          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Save your frequently used routes to access them quickly later.
          </p>

          <button
            onClick={() => setShowForm(true)}
            className="mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Add Your First Journey
          </button>
        </div>
      ) : (
        /* Journey List */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {journeys.map((journey) => (
            <div
              key={journey.journey_id}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                  {journey.transport_mode === "metro" ? (
                    <Train size={19} />
                  ) : (
                    <Bus size={19} />
                  )}

                  {journey.transport_mode === "any"
                    ? "Any Transport"
                    : journey.transport_mode === "metro"
                      ? "Metro Only"
                      : "Bus Only"}
                </div>

                <button
                  onClick={() => handleDelete(journey.journey_id)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                  title="Delete journey"
                  aria-label="Delete journey"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex flex-1 items-center gap-3">
                  <MapPin size={20} className="shrink-0 text-green-600" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">From</p>
                    <p className="truncate font-medium text-slate-800">
                      {journey.source}
                    </p>
                  </div>
                </div>

                <ArrowRight size={20} className="shrink-0 text-slate-400" />

                <div className="flex flex-1 items-center gap-3">
                  <MapPin size={20} className="shrink-0 text-red-500" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">To</p>
                    <p className="truncate font-medium text-slate-800">
                      {journey.destination}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Clock size={15} />
                  Saved on{" "}
                  {journey.created_at
                    ? new Date(journey.created_at).toLocaleDateString()
                    : "Unknown date"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SavedJourneys;
