
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

// Load backend environment variables
require("dotenv").config({
    path: path.resolve(__dirname, "../.env"),
});

const db = require("../config/db");

const GTFS_DIR = path.resolve(
    __dirname,
    "../../database/gtfs/delhi-buses"
);

const BATCH_SIZE = 1000;

// Convert GTFS date YYYYMMDD into MySQL date YYYY-MM-DD
const formatDate = (value) => {
    if (!value || !/^\d{8}$/.test(value)) {
        throw new Error(`Invalid GTFS date: ${value}`);
    }

    return `${value.substring(0, 4)}-${value.substring(4, 6)}-${value.substring(6, 8)}`;
};

// Convert optional numeric values
const numberOrNull = (value) => {
    return value === undefined || value === ""
        ? null
        : Number(value);
};

// Import one GTFS file in batches
async function importFile(filename, table, columns, transform) {
    const filePath = path.join(GTFS_DIR, filename);

    if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
    }

    console.log(`\nImporting ${filename}...`);

    const stream = fs.createReadStream(filePath).pipe(
        csv({
            mapHeaders: ({ header }) => header.replace(/^\uFEFF/, ""),
        })
    );

    let batch = [];
    let totalImported = 0;


    const updateColumns = columns.filter(
        (column) =>
            ![
                "agency_id",
                "stop_id",
                "route_id",
                "service_id",
                "trip_id",
                "stop_sequence",
            ].includes(column)
    );

    const flushBatch = async () => {
        if (batch.length === 0) return;

        const rowPlaceholders = batch
            .map(
                () => `(${columns.map(() => "?").join(", ")})`
            )
            .join(", ");

        const sql = `
      INSERT INTO ${table} (${columns.join(", ")})
      VALUES ${rowPlaceholders}
      ON DUPLICATE KEY UPDATE
      ${updateColumns.length
                ? updateColumns
                    .map((column) => `${column} = VALUES(${column})`)
                    .join(", ")
                : `${columns[0]} = VALUES(${columns[0]})`
            }
    `;

        const values = batch.flat();

        await db.promise().query(sql, values);

        totalImported += batch.length;
        batch = [];

        console.log(
            `${filename}: processed ${totalImported} rows`
        );
    };


    try {
        for await (const row of stream) {
            const values = transform(row);

            batch.push(values);

            if (batch.length >= BATCH_SIZE) {
                await flushBatch();
            }
        }

        await flushBatch();

        console.log(
            `Completed ${filename}: ${totalImported} rows processed.`
        );
    } catch (error) {
        stream.destroy();
        throw error;
    }
}

// Main import process
async function importGTFS() {
    try {
        console.log("Starting Delhi GTFS import...");
        console.log("Dataset:", GTFS_DIR);

        // 1. Agencies
        await importFile(
            "agency.txt",
            "agencies",
            [
                "agency_id",
                "agency_name",
                "agency_url",
                "agency_timezone",
            ],
            (row) => [
                row.agency_id,
                row.agency_name,
                row.agency_url || null,
                row.agency_timezone || null,
            ]
        );

        // 2. Stops
        await importFile(
            "stops.txt",
            "stops",
            [
                "stop_id",
                "stop_name",
                "stop_lat",
                "stop_lon",
                "location_type",
                "parent_station",
            ],
            (row) => [
                row.stop_id,
                row.stop_name,
                numberOrNull(row.stop_lat),
                numberOrNull(row.stop_lon),
                numberOrNull(row.location_type) ?? 0,
                row.parent_station || null,
            ]
        );

        // 3. Routes
        await importFile(
            "routes.txt",
            "routes",
            [
                "route_id",
                "agency_id",
                "route_short_name",
                "route_long_name",
                "route_type",
            ],
            (row) => [
                row.route_id,
                row.agency_id || null,
                row.route_short_name || null,
                row.route_long_name || null,
                Number(row.route_type),
            ]
        );

        // 4. unique service IDs
        await importFile(
            "trips.txt",
            "services",
            ["service_id"],
            (row) => [row.service_id]
        );

        await importFile(
            "calendar.txt",
            "services",
            ["service_id"],
            (row) => [row.service_id]
        );

        // 5. Service Calendar
        await importFile(
            "calendar.txt",
            "service_calendar",
            [
                "service_id",
                "monday",
                "tuesday",
                "wednesday",
                "thursday",
                "friday",
                "saturday",
                "sunday",
                "start_date",
                "end_date",
            ],
            (row) => [
                row.service_id,
                Number(row.monday),
                Number(row.tuesday),
                Number(row.wednesday),
                Number(row.thursday),
                Number(row.friday),
                Number(row.saturday),
                Number(row.sunday),
                formatDate(row.start_date),
                formatDate(row.end_date),
            ]
        );

        // 6. Trips
        await importFile(
            "trips.txt",
            "trips",
            [
                "trip_id",
                "route_id",
                "service_id",
                "trip_headsign",
                "direction_id",
            ],
            (row) => [
                row.trip_id,
                row.route_id,
                row.service_id,
                row.trip_headsign || null,
                numberOrNull(row.direction_id),
            ]
        );

        // 7. Stop Times
        await importFile(
            "stop_times.txt",
            "stop_times",
            [
                "trip_id",
                "stop_id",
                "arrival_time",
                "departure_time",
                "stop_sequence",
            ],
            (row) => [
                row.trip_id,
                row.stop_id,
                row.arrival_time || null,
                row.departure_time || null,
                Number(row.stop_sequence)
            ]
        );

        console.log("\n");
        console.log("Delhi GTFS import completed!");
        console.log("");
    } catch (error) {
        console.error("\nGTFS IMPORT FAILED:");
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        db.end();
    }
}

importGTFS();
