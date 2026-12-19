
const db = require("../config/db");

const MAX_INTERCHANGES = 3;
const MAX_CACHED_DATES = 2;

// Cache graph builds by travel date.
// Store promises so simultaneous searches share the same build.
const graphCache = new Map();

// Get the weekday column used by the GTFS calendar table.
function getWeekdayColumn(date) {
    const weekdays = [
        "sunday",
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
    ];

    return weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()];
}

// Find a stop by its name.
async function findStop(stopName) {
    const [rows] = await db.promise().query(
        `SELECT stop_id, stop_name, stop_lat, stop_lon
         FROM stops
         WHERE stop_name = ? OR stop_name LIKE ?
         ORDER BY
            CASE WHEN stop_name = ? THEN 0 ELSE 1 END,
            stop_name
         LIMIT 1`,
        [stopName, `%${stopName}%`, stopName]
    );

    return rows.length ? rows[0] : null;
}

// Load bus connections operating on the selected date.
async function loadConnections(travelDate) {
    const weekdayColumn = getWeekdayColumn(travelDate);

    // The weekday column is selected only from the fixed whitelist above.
    const query = `
        WITH active_services AS (
            SELECT sc.service_id
            FROM service_calendar sc
            WHERE sc.${weekdayColumn} = 1
              AND ? BETWEEN sc.start_date AND sc.end_date
              AND NOT EXISTS (
                  SELECT 1
                  FROM service_exceptions se
                  WHERE se.service_id = sc.service_id
                    AND se.exception_date = ?
                    AND se.exception_type = 2
              )

            UNION

            SELECT se.service_id
            FROM service_exceptions se
            WHERE se.exception_date = ?
              AND se.exception_type = 1
        ),

        trip_stops AS (
            SELECT
                t.trip_id,
                t.route_id,
                r.route_short_name,
                st.stop_id,
                st.departure_time,

                LEAD(st.stop_id) OVER (
                    PARTITION BY st.trip_id
                    ORDER BY st.stop_sequence
                ) AS next_stop_id,

                LEAD(st.arrival_time) OVER (
                    PARTITION BY st.trip_id
                    ORDER BY st.stop_sequence
                ) AS next_arrival_time

            FROM trips t
            JOIN routes r
                ON r.route_id = t.route_id
            JOIN stop_times st
                ON st.trip_id = t.trip_id
            JOIN active_services active
                ON active.service_id = t.service_id

            WHERE r.route_type = 3
        )

        SELECT
            current_stop.stop_id AS from_stop_id,
            current_stop.stop_name AS from_stop_name,
            current_stop.stop_lat AS from_lat,
            current_stop.stop_lon AS from_lon,

            next_stop.stop_id AS to_stop_id,
            next_stop.stop_name AS to_stop_name,
            next_stop.stop_lat AS to_lat,
            next_stop.stop_lon AS to_lon,

            ts.route_id,
            ts.route_short_name,

            (
                TIME_TO_SEC(ts.next_arrival_time) -
                TIME_TO_SEC(ts.departure_time)
            ) AS travel_seconds

        FROM trip_stops ts

        JOIN stops current_stop
            ON current_stop.stop_id = ts.stop_id

        JOIN stops next_stop
            ON next_stop.stop_id = ts.next_stop_id

        WHERE ts.next_stop_id IS NOT NULL
          AND ts.next_arrival_time IS NOT NULL
          AND ts.departure_time IS NOT NULL
          AND TIME_TO_SEC(ts.next_arrival_time) >
              TIME_TO_SEC(ts.departure_time)
    `;

    const [rows] = await db.promise().query(query, [
        travelDate,
        travelDate,
        travelDate,
    ]);

    return rows;
}

// Calculate distance between two coordinates in kilometres.
function calculateDistance(lat1, lon1, lat2, lon2) {
    const toRadians = (degrees) => (degrees * Math.PI) / 180;
    const earthRadius = 6371;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
            Math.cos(toRadians(lat2)) *
            Math.sin(dLon / 2) ** 2;

    return (
        earthRadius *
        2 *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    );
}

// Build a graph from the bus connections.
function buildGraph(connections) {
    const graph = new Map();

    for (const connection of connections) {
        const edge = {
            fromStopId: connection.from_stop_id,
            toStopId: connection.to_stop_id,

            fromStop: {
                stop_id: connection.from_stop_id,
                stop_name: connection.from_stop_name,
                stop_lat: Number(connection.from_lat),
                stop_lon: Number(connection.from_lon),
            },

            toStop: {
                stop_id: connection.to_stop_id,
                stop_name: connection.to_stop_name,
                stop_lat: Number(connection.to_lat),
                stop_lon: Number(connection.to_lon),
            },

            routeId: connection.route_id,
            routeName:
                connection.route_short_name || connection.route_id,

            travelSeconds: Number(connection.travel_seconds),

            distance: calculateDistance(
                Number(connection.from_lat),
                Number(connection.from_lon),
                Number(connection.to_lat),
                Number(connection.to_lon)
            ),
        };

        if (!graph.has(edge.fromStopId)) {
            graph.set(edge.fromStopId, []);
        }

        graph.get(edge.fromStopId).push(edge);
    }

    return graph;
}

// Get a cached graph, or build it if it is not cached.
async function getCachedGraph(travelDate) {
    if (graphCache.has(travelDate)) {
        // Refresh its position in the cache for LRU-style eviction.
        const cachedPromise = graphCache.get(travelDate);

        graphCache.delete(travelDate);
        graphCache.set(travelDate, cachedPromise);

        return cachedPromise;
    }

    const graphPromise = (async () => {
        const connections = await loadConnections(travelDate);
        return buildGraph(connections);
    })();

    // Store the promise immediately so concurrent searches reuse it.
    graphCache.set(travelDate, graphPromise);

    // Keep only the two most recently requested dates.
    while (graphCache.size > MAX_CACHED_DATES) {
        const oldestDate = graphCache.keys().next().value;
        graphCache.delete(oldestDate);
    }

    try {
        return await graphPromise;
    } catch (error) {
        // Remove failed builds so a later search can retry.
        if (graphCache.get(travelDate) === graphPromise) {
            graphCache.delete(travelDate);
        }

        throw error;
    }
}

// Priority queue used by the route-search algorithm.
class MinHeap {
    constructor(compare) {
        this.items = [];
        this.compare = compare;
    }

    isEmpty() {
        return this.items.length === 0;
    }

    push(item) {
        this.items.push(item);

        let index = this.items.length - 1;

        while (index > 0) {
            const parent = Math.floor((index - 1) / 2);

            if (
                this.compare(
                    this.items[parent],
                    this.items[index]
                ) <= 0
            ) {
                break;
            }

            [this.items[parent], this.items[index]] = [
                this.items[index],
                this.items[parent],
            ];

            index = parent;
        }
    }

    pop() {
        if (this.isEmpty()) {
            return null;
        }

        const minimum = this.items[0];
        const last = this.items.pop();

        if (this.items.length > 0) {
            this.items[0] = last;

            let index = 0;

            while (true) {
                const left = 2 * index + 1;
                const right = 2 * index + 2;
                let smallest = index;

                if (
                    left < this.items.length &&
                    this.compare(
                        this.items[left],
                        this.items[smallest]
                    ) < 0
                ) {
                    smallest = left;
                }

                if (
                    right < this.items.length &&
                    this.compare(
                        this.items[right],
                        this.items[smallest]
                    ) < 0
                ) {
                    smallest = right;
                }

                if (smallest === index) {
                    break;
                }

                [this.items[index], this.items[smallest]] = [
                    this.items[smallest],
                    this.items[index],
                ];

                index = smallest;
            }
        }

        return minimum;
    }
}

// Search for the best journey according to the selected objective.
function findBestJourney(graph, source, destination, objective) {
    const compare =
        objective === "minimum-interchanges"
            ? (a, b) =>
                  a.transfers - b.transfers ||
                  a.seconds - b.seconds
            : (a, b) =>
                  a.seconds - b.seconds ||
                  a.transfers - b.transfers;

    const heap = new MinHeap(compare);

    const startKey = `${source.stop_id}|START|0`;

    heap.push({
        key: startKey,
        stopId: source.stop_id,
        routeId: null,
        transfers: 0,
        seconds: 0,
    });

    const best = new Map([[startKey, 0]]);
    const previous = new Map();

    let destinationKey = null;

    while (!heap.isEmpty()) {
        const current = heap.pop();

        if (current.seconds !== best.get(current.key)) {
            continue;
        }

        if (current.stopId === destination.stop_id) {
            destinationKey = current.key;
            break;
        }

        const connections = graph.get(current.stopId) || [];

        for (const edge of connections) {
            const isChangingBus =
                current.routeId !== null &&
                current.routeId !== edge.routeId;

            const newTransfers =
                current.transfers + (isChangingBus ? 1 : 0);

            // Never allow more than 3 bus changes.
            if (newTransfers > MAX_INTERCHANGES) {
                continue;
            }

            const newSeconds =
                current.seconds + edge.travelSeconds;

            const newKey =
                `${edge.toStopId}|${edge.routeId}|${newTransfers}`;

            if (
                best.has(newKey) &&
                best.get(newKey) <= newSeconds
            ) {
                continue;
            }

            best.set(newKey, newSeconds);

            previous.set(newKey, {
                previousKey: current.key,
                edge,
            });

            heap.push({
                key: newKey,
                stopId: edge.toStopId,
                routeId: edge.routeId,
                transfers: newTransfers,
                seconds: newSeconds,
            });
        }
    }

    if (!destinationKey) {
        return null;
    }

    // Reconstruct the journey.
    const journeyEdges = [];
    let currentKey = destinationKey;

    while (currentKey !== startKey) {
        const step = previous.get(currentKey);

        if (!step) {
            return null;
        }

        journeyEdges.push(step.edge);
        currentKey = step.previousKey;
    }

    journeyEdges.reverse();

    if (journeyEdges.length === 0) {
        return null;
    }

    const stops = [
        {
            ...source,
            route_id: null,
            route_short_name: null,
        },
    ];

    const busRoutes = [];

    let totalDistance = 0;
    let totalTravelSeconds = 0;

    for (const edge of journeyEdges) {
        totalDistance += edge.distance;
        totalTravelSeconds += edge.travelSeconds;

        stops.push({
            ...edge.toStop,
            route_id: edge.routeId,
            route_short_name: edge.routeName,
        });

        const lastBus = busRoutes[busRoutes.length - 1];

        if (!lastBus || lastBus.routeId !== edge.routeId) {
            busRoutes.push({
                routeId: edge.routeId,
                routeName: edge.routeName,
            });
        }
    }

    const transfers = Math.max(0, busRoutes.length - 1);

    return {
        source: source.stop_name,
        destination: destination.stop_name,
        stops,

        totalStops: stops.length,
        intermediateStops: Math.max(0, stops.length - 2),

        totalDistance: Number(totalDistance.toFixed(2)),
        totalTravelSeconds,

        estimatedDuration: Math.ceil(totalTravelSeconds / 60),

        interchanges: transfers,
        busesUsed: busRoutes.length,
        busRoutes,

        objective,
    };
}

// Return both journey recommendations.
async function findJourneys(
    sourceName,
    destinationName,
    transportMode,
    travelDate
) {
    // Metro routing is not implemented yet.
    if (transportMode === "metro") {
        return {
            minimumInterchanges: null,
            fastestJourney: null,
        };
    }

    const [source, destination] = await Promise.all([
        findStop(sourceName),
        findStop(destinationName),
    ]);

    if (!source || !destination) {
        return {
            minimumInterchanges: null,
            fastestJourney: null,
        };
    }

    // Reuse the cached graph for this travel date.
    const graph = await getCachedGraph(travelDate);

    return {
        minimumInterchanges: findBestJourney(
            graph,
            source,
            destination,
            "minimum-interchanges"
        ),

        fastestJourney: findBestJourney(
            graph,
            source,
            destination,
            "fastest"
        ),
    };
}

module.exports = {
    findJourneys,
};
