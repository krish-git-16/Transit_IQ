
const db = require("../config/db");

// Get history of logged-in user
const getHistory = (req, res) => {
  const userId = req.user.userId;

  db.query(
    `SELECT history_id, source, destination,
            transport_mode, searched_at
     FROM journey_history
     WHERE user_id = ?
     ORDER BY searched_at DESC`,
    [userId],
    (err, results) => {
      if (err) {
        console.error("Fetch history error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to fetch journey history.",
        });
      }

      res.status(200).json({
        success: true,
        data: results,
      });
    }
  );
};

// Add a journey search to history
const addHistory = (req, res) => {
  const userId = req.user.userId;
  const { source, destination, transportMode } = req.body;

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

  if (!["any", "metro", "bus"].includes(transportMode)) {
    return res.status(400).json({
      success: false,
      message: "Invalid transport mode.",
    });
  }

  db.query(
    `INSERT INTO journey_history
     (user_id, source, destination, transport_mode)
     VALUES (?, ?, ?, ?)`,
    [userId, source.trim(), destination.trim(), transportMode],
    (err, result) => {
      if (err) {
        console.error("Add history error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to save journey history.",
        });
      }

      res.status(201).json({
        success: true,
        message: "Journey history added.",
        data: {
          historyId: result.insertId,
        },
      });
    }
  );
};

// Delete one history entry
const deleteHistory = (req, res) => {
  const userId = req.user.userId;
  const historyId = req.params.id;

  db.query(
    `DELETE FROM journey_history
     WHERE history_id = ? AND user_id = ?`,
    [historyId, userId],
    (err, result) => {
      if (err) {
        console.error("Delete history error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to delete history entry.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "History entry not found.",
        });
      }

      res.status(200).json({
        success: true,
        message: "History entry deleted.",
      });
    }
  );
};

// Clear all history of logged-in user
const clearHistory = (req, res) => {
  const userId = req.user.userId;

  db.query(
    "DELETE FROM journey_history WHERE user_id = ?",
    [userId],
    (err) => {
      if (err) {
        console.error("Clear history error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to clear journey history.",
        });
      }

      res.status(200).json({
        success: true,
        message: "Journey history cleared.",
      });
    }
  );
};

module.exports = {
  getHistory,
  addHistory,
  deleteHistory,
  clearHistory,
};
