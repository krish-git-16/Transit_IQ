
const express = require("express");
const router = express.Router();

const {
  getAllStops,
  getNearbyStops,
} = require("../controllers/stopController");

// Get nearby stops using GPS coordinates
router.get("/nearby", getNearbyStops);

// Get all stops with search and pagination
router.get("/", getAllStops);

module.exports = router;
