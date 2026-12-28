import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { Layout } from "./components/Layout";
import { ErrorBoundary } from "./components/ErrorBoundary";

const Landing = lazy(() => import("./pages/Landing/Landing").then((m) => ({ default: m.Landing })));
const Login = lazy(() => import("./pages/Auth/Login").then((m) => ({ default: m.Login })));
const Register = lazy(() => import("./pages/Auth/Register").then((m) => ({ default: m.Register })));
const ForgotPassword = lazy(() =>
  import("./pages/Auth/ForgotPassword").then((m) => ({ default: m.ForgotPassword }))
);
const DesignSystem = lazy(() =>
  import("./pages/DesignSystem/DesignSystem").then((m) => ({ default: m.DesignSystem }))
);
const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard").then((m) => ({ default: m.Dashboard })));
const Gym = lazy(() => import("./pages/Gym/Gym").then((m) => ({ default: m.Gym })));
const ExerciseDetail = lazy(() =>
  import("./pages/Gym/ExerciseDetail").then((m) => ({ default: m.ExerciseDetail }))
);
const WorkoutMode = lazy(() =>
  import("./pages/WorkoutMode/WorkoutMode").then((m) => ({ default: m.WorkoutMode }))
);
const Running = lazy(() => import("./pages/Running/Running").then((m) => ({ default: m.Running })));
const Progress = lazy(() => import("./pages/Progress/Progress").then((m) => ({ default: m.Progress })));
const Profile = lazy(() => import("./pages/Profile/Profile").then((m) => ({ default: m.Profile })));
const Settings = lazy(() => import("./pages/Settings/Settings").then((m) => ({ default: m.Settings })));
const Privacy = lazy(() => import("./pages/Legal/LegalPages").then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import("./pages/Legal/LegalPages").then((m) => ({ default: m.Terms })));
const NotFound = lazy(() => import("./pages/NotFound/NotFound").then((m) => ({ default: m.NotFound })));

const RouteSpinner: React.FC = () => (
  <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-secondary)] flex items-center justify-center">
    <span className="text-xs font-medium">Loading...</span>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
};

const ProtectedWorkoutRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <AuthProvider>
              <Suspense fallback={<RouteSpinner />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Landing />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/design-system" element={<DesignSystem />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />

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
                    path="/gym/exercise/:exerciseId"
                    element={
                      <ProtectedRoute>
                        <ExerciseDetail />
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

                  {/* Standalone Full-Screen Workout Mode */}
                  <Route
                    path="/gym/workout/:planId"
                    element={
                      <ProtectedWorkoutRoute>
                        <WorkoutMode />
                      </ProtectedWorkoutRoute>
                    }
                  />

                  {/* Branded 404 */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
