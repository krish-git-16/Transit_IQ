
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
  getSavedJourneys,
  saveJourney,
  deleteSavedJourney,
} = require("../controllers/savedJourneyController");

// All routes require authentication
router.get("/", verifyToken, getSavedJourneys);

router.post("/", verifyToken, saveJourney);

router.delete("/:id", verifyToken, deleteSavedJourney);

module.exports = router;
