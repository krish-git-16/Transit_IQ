
import { useState } from "react";
import {
    Bus,
    Bell,
    MapPin,
    RotateCcw,
    Save,
    CheckCircle,
} from "lucide-react";

const defaultSettings = {
    transport: "Bus",
    distanceUnit: "Kilometers",
    notifications: true,
};

function getInitialSettings() {
    try {
        const saved = localStorage.getItem("transitiq_settings");

        return saved
            ? { ...defaultSettings, ...JSON.parse(saved) }
            : { ...defaultSettings };
    } catch {
        return { ...defaultSettings };
    }
}

function notifySettingsUpdated(settings) {
    window.dispatchEvent(
        new CustomEvent("transitiq-settings-updated", {
            detail: settings,
        })
    );
}

function Settings() {
    const [settings, setSettings] = useState(getInitialSettings);
    const [savedMessage, setSavedMessage] = useState("");

    const updateSetting = (key, value) => {
        setSettings((prev) => ({
            ...prev,
            [key]: value,
        }));

        setSavedMessage("");
    };

    const handleSave = () => {
        localStorage.setItem(
            "transitiq_settings",
            JSON.stringify(settings)
        );

        notifySettingsUpdated(settings);
        setSavedMessage("Settings saved successfully.");
    };

    const handleReset = () => {
        const confirmed = window.confirm(
            "Reset all preferences to their default values?"
        );

        if (!confirmed) return;

        const resetSettings = { ...defaultSettings };

        setSettings(resetSettings);

        localStorage.setItem(
            "transitiq_settings",
            JSON.stringify(resetSettings)
        );

        notifySettingsUpdated(resetSettings);
        setSavedMessage("Settings restored to defaults.");
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-800">
                    Settings
                </h1>
                <p className="mt-2 text-slate-500">
                    Manage your TransitIQ application preferences.
                </p>
            </div>

            <div className="max-w-4xl space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="rounded-lg bg-blue-50 p-3">
                            <Bus size={23} className="text-blue-600" />
                        </div>
                        <div>
                            <h2 className="font-semibold text-slate-800">
                                Transport Preferences
                            </h2>
                            <p className="text-sm text-slate-500">
                                Choose your preferred transport option.
                            </p>
                        </div>
                    </div>

                    <label className="mb-2 block text-sm font-medium text-slate-700">
                        Default Transport Mode
                    </label>

                    <select
                        value={settings.transport}
                        onChange={(e) =>
                            updateSetting("transport", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 md:max-w-md"
                    >
                        <option value="Bus">Bus</option>
                        <option value="Metro">Metro</option>
                        <option value="Bus + Metro">Bus + Metro</option>
                    </select>

                    <p className="mt-2 text-xs text-slate-400">
                        Metro options are saved as preferences; metro routing
                        is not currently implemented.
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="rounded-lg bg-green-50 p-3">
                            <MapPin size={23} className="text-green-600" />
                        </div>
                        <div>
                            <h2 className="font-semibold text-slate-800">
                                Distance Preferences
                            </h2>
                            <p className="text-sm text-slate-500">
                                Select how distances should be displayed.
                            </p>
                        </div>
                    </div>

                    <label className="mb-2 block text-sm font-medium text-slate-700">
                        Distance Unit
                    </label>

                    <select
                        value={settings.distanceUnit}
                        onChange={(e) =>
                            updateSetting("distanceUnit", e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 md:max-w-md"
                    >
                        <option value="Kilometers">Kilometers (km)</option>
                        <option value="Miles">Miles (mi)</option>
                    </select>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-purple-50 p-3">
                                <Bell size={23} className="text-purple-600" />
                            </div>
                            <div>
                                <h2 className="font-semibold text-slate-800">
                                    Journey Notifications
                                </h2>
                                <p className="text-sm text-slate-500">
                                    Enable or disable notification preferences.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            role="switch"
                            aria-checked={settings.notifications}
                            onClick={() =>
                                updateSetting(
                                    "notifications",
                                    !settings.notifications
                                )
                            }
                            className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                                settings.notifications
                                    ? "bg-blue-600"
                                    : "bg-slate-300"
                            }`}
                        >
                            <span
                                className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                                    settings.notifications
                                        ? "left-6"
                                        : "left-1"
                                }`}
                            />
                        </button>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                    <div>
                        <h2 className="font-semibold text-slate-800">
                            Save Preferences
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Preferences are stored in this browser.
                        </p>

                        {savedMessage && (
                            <p className="mt-2 flex items-center gap-2 text-sm text-green-600">
                                <CheckCircle size={16} />
                                {savedMessage}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={handleReset}
                            className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
                        >
                            <RotateCcw size={17} />
                            Reset
                        </button>

                        <button
                            onClick={handleSave}
                            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
                        >
                            <Save size={17} />
                            Save Settings
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Settings;
