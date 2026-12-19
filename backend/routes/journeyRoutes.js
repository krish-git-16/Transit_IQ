
const express = require("express");
const router = express.Router();

const { planJourney } = require("../controllers/journeyController");

router.post("/plan", planJourney);

module.exports = router;
