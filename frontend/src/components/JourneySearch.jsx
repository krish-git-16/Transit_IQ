
import { useState } from "react";
import { MapPin, Navigation, ArrowDownUp, Search } from "lucide-react";

function JourneySearch() {
  const [source, setSource] = useState("DTU, Delhi");
  const [destination, setDestination] = useState("Connaught Place, Delhi");

  const swapLocations = () => {
    setSource(destination);
    setDestination(source);
  };

  const handleSearch = (e) => {
    e.preventDefault();

    if (!source.trim() || !destination.trim()) {
      alert("Please enter both locations");
      return;
    }

    if (source.trim().toLowerCase() === destination.trim().toLowerCase()) {
      alert("Source and destination must be different");
      return;
    }

    alert(`Journey search: ${source} → ${destination}`);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="mb-5">
        <h3 className="text-lg font-semibold text-slate-800">
          Plan Your Journey
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Find the best public transport route
        </p>
      </div>

      <form onSubmit={handleSearch} className="space-y-4">

        <div className="relative">
          <label className="mb-2 block text-sm font-medium text-slate-600">
            Starting Point
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-blue-500">
            <MapPin size={19} className="text-green-600" />

            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Enter starting location"
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
            />
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={swapLocations}
            className="rounded-full border border-slate-200 bg-slate-50 p-2 text-blue-600 hover:bg-blue-50"
            aria-label="Swap locations"
          >
            <ArrowDownUp size={18} />
          </button>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-600">
            Destination
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 focus-within:border-blue-500">
            <Navigation size={19} className="text-red-500" />

            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Enter destination"
              className="w-full bg-transparent text-sm text-slate-700 outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-medium text-white transition hover:bg-blue-700"
        >
          <Search size={18} />
          Search Routes
        </button>

      </form>
    </div>
  );
}

export default JourneySearch;
