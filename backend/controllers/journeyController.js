
const { findJourneys } = require("../services/journeyService");

// Get today's date in YYYY-MM-DD format.
function getTodayDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Validate YYYY-MM-DD and ensure it is a real calendar date.
function isValidDate(date) {
    if (typeof date !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsed = new Date(`${date}T00:00:00Z`);

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
    );
}

// Format a journey before sending it to the frontend.
function formatJourney(journey) {
    if (!journey) return null;

    return {
        source: journey.source,
        destination: journey.destination,

        stops: journey.stops,
        totalStops: journey.totalStops,
        intermediateStops: journey.intermediateStops,

        totalDistance: journey.totalDistance,
        estimatedDuration: journey.estimatedDuration,
        totalTravelSeconds: journey.totalTravelSeconds,

        interchanges: journey.interchanges,
        busesUsed: journey.busesUsed,
        busRoutes: journey.busRoutes,

        objective: journey.objective,
    };
}

async function planJourney(req, res) {
    try {
        const {
            source,
            destination,
            transportMode = "any",
            travelDate = getTodayDate(),
        } = req.body;

        // Validate source and destination.
        if (
            typeof source !== "string" ||
            typeof destination !== "string" ||
            !source.trim() ||
            !destination.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Source and destination are required.",
            });
        }

        // Validate transport mode.
        if (!["any", "metro", "bus"].includes(transportMode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid transport mode.",
            });
        }

        // Validate travel date.
        if (!isValidDate(travelDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid travel date. Use YYYY-MM-DD format.",
            });
        }

        // Prevent past travel dates.
        if (travelDate < getTodayDate()) {
            return res.status(400).json({
                success: false,
                message: "Travel date cannot be in the past.",
            });
        }

        // Prevent identical source and destination.
        if (
            source.trim().toLowerCase() ===
            destination.trim().toLowerCase()
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Starting point and destination cannot be the same.",
            });
        }

        // Calculate both journey recommendations.
        const journeys = await findJourneys(
            source.trim(),
            destination.trim(),
            transportMode,
            travelDate
        );

        const minimumInterchanges = formatJourney(
            journeys.minimumInterchanges
        );

        const fastestJourney = formatJourney(
            journeys.fastestJourney
        );

        // No journey was found.
        if (!minimumInterchanges && !fastestJourney) {
            return res.status(404).json({
                success: false,
                message:
                    transportMode === "metro"
                        ? "Metro journey planning is not available yet."
                        : "No bus journey found for the selected date.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Journey recommendations calculated successfully.",

            data: {
                source: source.trim(),
                destination: destination.trim(),

                transportMode,
                travelDate,

                maximumInterchanges: 3,

                recommendations: {
                    minimumInterchanges,
                    fastestJourney,
                },
            },
        });

    } catch (error) {
        console.error("Journey planning error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to plan journey.",
        });
    }
}

module.exports = { planJourney };
