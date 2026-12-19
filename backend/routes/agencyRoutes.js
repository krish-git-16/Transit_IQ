
const express = require("express");
const router = express.Router();

const {
  getAllAgencies,
} = require("../controllers/agencyController");

router.get("/", getAllAgencies);

module.exports = router;
