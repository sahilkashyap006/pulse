
import React from "react";
import ReactDOM from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import App from "./App";
import Auth from "./pages/Auth";
import MonitorDetails from "./pages/MonitorDetails";
import StatusPages from "./pages/StatusPages";
import PublicStatusPage from "./pages/PublicStatusPage";

import {
  AuthProvider,
  useAuth,
} from "./context/AuthContext";

import "./index.css";

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  return isAuthenticated
    ? children
    : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated
            ? <Navigate to="/" replace />
            : <Auth />
        }
      />

      <Route
        path="/monitor/:id"
        element={
          <ProtectedRoute>
            <MonitorDetails />
          </ProtectedRoute>
        }
      />

      <Route
        path="/status-pages"
        element={
          <ProtectedRoute>
            <StatusPages />
          </ProtectedRoute>
        }
      />

      {/* Public route: login is NOT required */}
      <Route
        path="/status/:slug"
        element={<PublicStatusPage />}
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <App />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
