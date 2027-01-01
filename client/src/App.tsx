import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
const Layout = React.lazy(() => import("./components/Layout").then((m) => ({ default: m.Layout })));

// Pages
import { Login } from "./pages/Auth/Login";
import { Register } from "./pages/Auth/Register";
import { ForgotPassword } from "./pages/Auth/ForgotPassword";
import { Dashboard } from "./pages/Dashboard/Dashboard";
const Gym = React.lazy(() => import("./pages/Gym/Gym").then((m) => ({ default: m.Gym })));
const WorkoutMode = React.lazy(() =>
  import("./pages/WorkoutMode/WorkoutMode").then((m) => ({ default: m.WorkoutMode }))
);
const Running = React.lazy(() => import("./pages/Running/Running").then((m) => ({ default: m.Running })));
const Progress = React.lazy(() => import("./pages/Progress/Progress").then((m) => ({ default: m.Progress })));
import { Profile } from "./pages/Profile/Profile";
import { Settings } from "./pages/Settings/Settings";
import { Landing } from "./pages/Landing/Landing";

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#EEF5FB] dark:bg-slate-950 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-500 mt-3 font-['Plus_Jakarta_Sans']">
          Loading FitTrack...
        </span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <React.Suspense
              fallback={
                <div className="ft-loading" role="status">
                  Loading FitTrack…
                </div>
              }
            >
              <Routes>
                {/* Public Routes - Accessible at all times */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />

                {/* Protected App Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/gym"
                  element={
                    <ProtectedRoute>
                      <Gym />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/running"
                  element={
                    <ProtectedRoute>
                      <Running />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/progress"
                  element={
                    <ProtectedRoute>
                      <Progress />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  }
                />

                {/* Standalone Full-screen Workout Mode (Protected, outside standard Layout) */}
                <Route
                  path="/gym/workout/:planId"
                  element={
                    <ProtectedWorkoutRoute>
                      <WorkoutMode />
                    </ProtectedWorkoutRoute>
                  }
                />

                {/* Landing & Default Routes */}
                <Route path="/" element={<Landing />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </React.Suspense>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

const ProtectedWorkoutRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-400 mt-3 font-mono">Preparing Workout...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default App;
