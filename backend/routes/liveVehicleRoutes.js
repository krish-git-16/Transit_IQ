
const express = require("express");
const router = express.Router();

const { getLiveVehicles } = require("../services/liveVehicleService");

router.get("/", async (req, res) => {
  try {
    const data = await getLiveVehicles();
    res.status(200).json(data);
  } catch (error) {
    console.error("Live vehicle error:", error.message);
    res.status(500).json({
      message: "Failed to fetch live vehicle positions",
    });
  }
});

module.exports = router;
