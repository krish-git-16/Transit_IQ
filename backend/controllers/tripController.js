
const db = require("../config/db");

const getAllTrips = (req, res) => {
  const search = (req.query.search || "").trim();

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query.limit, 10) || 20)
  );

  const offset = (page - 1) * limit;

  const searchCondition = search
    ? "WHERE t.trip_id LIKE ? OR t.trip_headsign LIKE ?"
    : "";

  const searchValues = search
    ? [`%${search}%`, `%${search}%`]
    : [];

  const countSql = `
    SELECT COUNT(*) AS total
    FROM trips t
    ${searchCondition}
  `;

  db.query(countSql, searchValues, (countError, countResults) => {
    if (countError) {
      console.error("Error counting trips:", countError.message);
      return res.status(500).json({
        success: false,
        message: "Failed to count trips",
      });
    }

    const total = countResults[0].total;
    const totalPages = Math.ceil(total / limit);

    const dataSql = `
      SELECT
        t.trip_id,
        t.route_id,
        r.route_short_name,
        r.route_long_name,
        t.service_id,
        t.trip_headsign,
        t.direction_id
      FROM trips t
      LEFT JOIN routes r ON t.route_id = r.route_id
      ${searchCondition}
      ORDER BY t.trip_id
      LIMIT ? OFFSET ?
    `;

    const dataValues = [...searchValues, limit, offset];

    db.query(dataSql, dataValues, (dataError, results) => {
      if (dataError) {
        console.error("Error fetching trips:", dataError.message);
        return res.status(500).json({
          success: false,
          message: "Failed to fetch trips",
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
};

module.exports = { getAllTrips };
