
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import AppLayout from "./components/AppLayout";

import Dashboard from "./pages/Dashboard";
import JourneyPlanner from "./pages/JourneyPlanner";
import LiveTracking from "./pages/LiveTracking";
import NearbyStops from "./pages/NearbyStops";
import SavedJourneys from "./pages/SavedJourneys";
import History from "./pages/History";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Register from "./pages/Register";

// Protect pages that require authentication
function ProtectedRoute({ children }) {
  const token = localStorage.getItem("transitiq_token");
  const location = useLocation();

  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
}

function App() {
  return (
    <Routes>
      {/* Public authentication pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Main application */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />

        <Route
          path="/journey-planner"
          element={<JourneyPlanner />}
        />

        <Route
          path="/live-tracking"
          element={<LiveTracking />}
        />

        <Route
          path="/nearby-stops"
          element={<NearbyStops />}
        />

        <Route
          path="/saved-journeys"
          element={
            <ProtectedRoute>
              <SavedJourneys />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <History />
            </ProtectedRoute>
          }
        />

        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
