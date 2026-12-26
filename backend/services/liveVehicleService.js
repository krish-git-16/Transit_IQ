const fs = require("fs");
const path = require("path");
const GtfsRealtime = require("gtfs-realtime-bindings");

async function getLiveVehicles() {
  const response = await fetch(process.env.DELHI_OTD_API_URL, {
    headers: {
      "x-api-key": process.env.DELHI_OTD_API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(`Delhi OTD API error: ${response.status}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  
  const routesFile = path.join(
  __dirname,
  "../../database/gtfs/delhi-buses/routes.txt"
);

const routeMap = new Map();

const routeLines = fs.readFileSync(routesFile, "utf8").split(/\r?\n/);

routeLines.slice(1).forEach((line) => {
  const columns = line.split(",");

  const routeId = columns[1];
  const routeNumber = columns[3];

  if (routeId && routeNumber) {
    routeMap.set(routeId, routeNumber);
  }
});

  const feed =
    GtfsRealtime.transit_realtime.FeedMessage.decode(buffer);

  const vehicles = feed.entity
    .filter((entity) => entity.vehicle?.position)
    .map((entity) => ({
      id: entity.id,
      vehicleId: entity.vehicle.vehicle?.id || entity.id,
      routeId: entity.vehicle.trip?.routeId || null,
      routeNumber: routeMap.get(
          entity.vehicle.trip?.routeId
      ) || null,
      latitude: entity.vehicle.position.latitude,
      longitude: entity.vehicle.position.longitude,
      bearing: entity.vehicle.position.bearing ?? null,
      speed: entity.vehicle.position.speed ?? null,
      timestamp: entity.vehicle.timestamp?.toString() || null,
    }));

  return {
    totalVehicles: vehicles.length,
    feedTimestamp: feed.header.timestamp?.toString() || null,
    vehicles,
  };
}

module.exports = { getLiveVehicles };
