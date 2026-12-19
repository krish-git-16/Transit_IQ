
const db = require("../config/db");

// Get saved journeys of logged-in user
const getSavedJourneys = (req, res) => {
  const userId = req.user.userId;

  db.query(
    `SELECT journey_id, source, destination,
            transport_mode, created_at
     FROM saved_journeys
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId],
    (err, results) => {
      if (err) {
        console.error("Fetch saved journeys error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to fetch saved journeys.",
        });
      }

      res.status(200).json({
        success: true,
        data: results,
      });
    }
  );
};

// Save a new journey
const saveJourney = (req, res) => {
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
    `INSERT INTO saved_journeys
     (user_id, source, destination, transport_mode)
     VALUES (?, ?, ?, ?)`,
    [
      userId,
      source.trim(),
      destination.trim(),
      transportMode,
    ],
    (err, result) => {
      if (err) {
        console.error("Save journey error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to save journey.",
        });
      }

      res.status(201).json({
        success: true,
        message: "Journey saved successfully.",
        data: {
          journeyId: result.insertId,
        },
      });
    }
  );
};

// Delete a saved journey belonging to logged-in user
const deleteSavedJourney = (req, res) => {
  const userId = req.user.userId;
  const journeyId = req.params.id;

  db.query(
    `DELETE FROM saved_journeys
     WHERE journey_id = ? AND user_id = ?`,
    [journeyId, userId],
    (err, result) => {
      if (err) {
        console.error("Delete journey error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Unable to delete journey.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Saved journey not found.",
        });
      }

      res.status(200).json({
        success: true,
        message: "Journey deleted successfully.",
      });
    }
  );
};

module.exports = {
  getSavedJourneys,
  saveJourney,
  deleteSavedJourney,
};
