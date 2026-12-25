
// Load environment variables first
require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Database connection
const db = require("./config/db");

// Import routes

const stopRoutes = require("./routes/stopRoutes");
const routeRoutes = require("./routes/routeRoutes");
const agencyRoutes = require("./routes/agencyRoutes");
const tripRoutes = require("./routes/tripRoutes");
const journeyRoutes = require("./routes/journeyRoutes");
const authRoutes = require("./routes/authRoutes");
const verifyToken = require("./middleware/authMiddleware");
const savedJourneyRoutes = require("./routes/savedJourneyRoutes");
const historyRoutes = require("./routes/historyRoutes");
const liveVehicleRoutes = require("./routes/liveVehicleRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/stops", stopRoutes);
app.use("/api/routes", routeRoutes);
app.use("/api/agencies", agencyRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/journeys", journeyRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/saved-journeys", savedJourneyRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/live-vehicles", liveVehicleRoutes);
// Welcome route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to TransitIQ Backend API",
  });
});

// Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TransitIQ API is running successfully",
  });
});
// Protected authentication test route
app.get("/api/auth/profile", verifyToken, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication verified successfully.",
    user: req.user,
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`TransitIQ backend running on port ${PORT}`);
});
