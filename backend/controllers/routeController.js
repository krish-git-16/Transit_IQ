
const db = require("../config/db");

// Get all routes with search and pagination
const getAllRoutes = (req, res) => {
  const search = (req.query.search || "").trim();

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query.limit, 10) || 20)
  );

  const offset = (page - 1) * limit;

  const searchCondition = search
    ? `WHERE route_short_name LIKE ?
       OR route_long_name LIKE ?`
    : "";

  const searchValues = search
    ? [`%${search}%`, `%${search}%`]
    : [];

  const countSql = `
    SELECT COUNT(*) AS total
    FROM routes
    ${searchCondition}
  `;

  db.query(countSql, searchValues, (countError, countResults) => {
    if (countError) {
      console.error("Route count error:", countError.message);

      return res.status(500).json({
        success: false,
        message: "Failed to count routes",
      });
    }

    const total = countResults[0].total;

    const dataSql = `
      SELECT
        r.route_id,
        r.route_short_name,
        r.route_long_name,
        r.route_type,
        a.agency_name
      FROM routes r
      LEFT JOIN agencies a
        ON r.agency_id = a.agency_id
      ${searchCondition}
      ORDER BY r.route_short_name
      LIMIT ? OFFSET ?
    `;

    const dataValues = [...searchValues, limit, offset];

    db.query(dataSql, dataValues, (dataError, results) => {
      if (dataError) {
        console.error("Route fetch error:", dataError.message);

        return res.status(500).json({
          success: false,
          message: "Failed to fetch routes",
        });
      }

      res.status(200).json({
        success: true,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
        count: results.length,
        data: results,
      });
    });
  });
};

module.exports = { getAllRoutes };
