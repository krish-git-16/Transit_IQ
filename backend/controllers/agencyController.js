
const db = require("../config/db");

// Get all transport agencies
const getAllAgencies = (req, res) => {
  const search = (req.query.search || "").trim();

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(req.query.limit, 10) || 20)
  );

  const offset = (page - 1) * limit;

  const searchCondition = search
    ? "WHERE agency_name LIKE ?"
    : "";

  const searchValues = search ? [`%${search}%`] : [];

  const countSql = `
    SELECT COUNT(*) AS total
    FROM agencies
    ${searchCondition}
  `;

  db.query(countSql, searchValues, (countError, countResults) => {
    if (countError) {
      console.error("Agency count error:", countError.message);

      return res.status(500).json({
        success: false,
        message: "Failed to count agencies",
      });
    }

    const total = countResults[0].total;

    const dataSql = `
      SELECT
        agency_id,
        agency_name,
        agency_url,
        agency_timezone
      FROM agencies
      ${searchCondition}
      ORDER BY agency_name
      LIMIT ? OFFSET ?
    `;

    const dataValues = [...searchValues, limit, offset];

    db.query(dataSql, dataValues, (dataError, results) => {
      if (dataError) {
        console.error("Agency fetch error:", dataError.message);

        return res.status(500).json({
          success: false,
          message: "Failed to fetch agencies",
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

module.exports = { getAllAgencies };
