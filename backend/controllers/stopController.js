
const db = require("../config/db");

// Get all stops with search and pagination
const getAllStops = (req, res) => {
  try {
    const search = (req.query.search || "").trim();

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const offset = (page - 1) * limit;

    const searchCondition = search
      ? "WHERE stop_name LIKE ?"
      : "";

    const searchValues = search ? [`%${search}%`] : [];

    const countSql = `
      SELECT COUNT(*) AS total
      FROM stops
      ${searchCondition}
    `;

    db.query(countSql, searchValues, (countError, countResults) => {
      if (countError) {
        console.error("Count error:", countError.message);

        return res.status(500).json({
          success: false,
          message: "Failed to count transport stops",
        });
      }

      const total = countResults[0].total;
      const totalPages = Math.ceil(total / limit);

      const dataSql = `
        SELECT *
        FROM stops
        ${searchCondition}
        ORDER BY stop_name
        LIMIT ? OFFSET ?
      `;

      const dataValues = [...searchValues, limit, offset];

      db.query(dataSql, dataValues, (dataError, results) => {
        if (dataError) {
          console.error("Fetch error:", dataError.message);

          return res.status(500).json({
            success: false,
            message: "Failed to fetch transport stops",
          });
        }

        res.status(200).json({
          success: true,
          pagination: {
            total,
            page,
            limit,
            totalPages,
          },
          count: results.length,
          data: results,
        });
      });
    });
  } catch (error) {
    console.error("Unexpected error:", error.message);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Find nearby stops using GPS coordinates
// Find nearest bus stops using GPS coordinates
const getNearbyStops = (req, res) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);
  const radius = Number(req.query.radius ?? 3);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query.limit, 10) || 10)
  );

  if (
    req.query.latitude === undefined ||
    req.query.longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid latitude and longitude are required.",
    });
  }

  if (!Number.isFinite(radius) || radius <= 0 || radius > 50) {
    return res.status(400).json({
      success: false,
      message: "Radius must be greater than 0 and at most 50 km.",
    });
  }

  const sql = `
    SELECT
      stop_id,
      stop_name,
      stop_lat,
      stop_lon,
      (
        6371 * ACOS(
          LEAST(1, GREATEST(-1,
            COS(RADIANS(?)) *
            COS(RADIANS(stop_lat)) *
            COS(RADIANS(stop_lon) - RADIANS(?)) +
            SIN(RADIANS(?)) *
            SIN(RADIANS(stop_lat))
          ))
        )
      ) AS distance
    FROM stops
    WHERE stop_lat IS NOT NULL
      AND stop_lon IS NOT NULL
    HAVING distance <= ?
    ORDER BY distance ASC
    LIMIT ?
  `;

  db.query(
    sql,
    [latitude, longitude, latitude, radius, limit],
    (error, results) => {
      if (error) {
        console.error("Nearby stops error:", error.message);

        return res.status(500).json({
          success: false,
          message: "Unable to find nearby stops.",
        });
      }

      res.status(200).json({
        success: true,
        count: results.length,
        radius,
        data: results,
      });
    }
  );
};

module.exports = {
  getAllStops,
  getNearbyStops,
};
