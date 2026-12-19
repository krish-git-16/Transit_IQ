
const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
  getHistory,
  addHistory,
  deleteHistory,
  clearHistory,
} = require("../controllers/historyController");

router.get("/", verifyToken, getHistory);
router.post("/", verifyToken, addHistory);
router.delete("/clear", verifyToken, clearHistory);
router.delete("/:id", verifyToken, deleteHistory);

module.exports = router;
