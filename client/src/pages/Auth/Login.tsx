import { CloudStatus } from "./CloudStatus";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, AlertCircle, Dumbbell, Footprints, Play } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { Logo } from "../../components/Logo";
import { Button, Input, Badge } from "../../components/ui";

export const Login: React.FC = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState<{ identifier?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { user, isDemo, login, demoLogin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) nextErrors.identifier = "Enter your email or username.";
    if (!password) nextErrors.password = "Enter your password.";

    setFieldError(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setError(null);
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      showToast("Signed in to FitTrack.", "success");
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid credentials. Check your email or password.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      await demoLogin();
      showToast("Entered isolated Demo Mode (Alex Mercer).", "success");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-2">
      {/* Left: Auth Form */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="FitTrack Home">
            <Logo size="md" showText />
          </Link>
          <Link
            to="/register"
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Create account
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight">Sign in to FitTrack</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Access your gym logs, GPS runs, and progress trends.
            </p>
          </div>

          {user && (
            <div className="p-3 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)] flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="text-[var(--text-secondary)]">Signed in {isDemo ? "(Demo)" : ""} as</div>
                <div className="font-semibold text-[var(--text-primary)]">{user.name}</div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="px-3 py-1.5 rounded-[8px] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold"
                >
                  Dashboard
                </Link>
                <Button variant="ghost" size="sm" onClick={() => logout()}>
                  Sign out
                </Button>
              </div>
            </div>
          )}

          <CloudStatus login />
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-[8px] bg-[var(--status-error-bg)] border border-[var(--status-error)]/30 flex items-start gap-2.5 text-xs text-[var(--status-error)] font-medium"
            >
              <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Email or Username"
              type="text"
              autoComplete="username"
              placeholder="athlete@fittrack.app"
              value={identifier}
              error={fieldError.identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (fieldError.identifier) setFieldError((p) => ({ ...p, identifier: undefined }));
              }}
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="text-xs font-medium text-[var(--text-secondary)]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[var(--accent-text)] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                error={fieldError.password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldError.password) setFieldError((p) => ({ ...p, password: undefined }));
                }}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                }
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              rightIcon={<ArrowRight size={16} strokeWidth={1.5} />}
            >
              Sign in
            </Button>
          </form>

          <Link className="ft-link block text-center" to="/forgot-password?mode=login">
            Sign in with an email code
          </Link>
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-default)]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[var(--bg-base)] px-3 text-[var(--text-tertiary)]">or</span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={handleDemo}
            leftIcon={<Play size={15} strokeWidth={1.5} />}
          >
            Try demo account
          </Button>

          <p className="text-xs text-center text-[var(--text-secondary)]">
            New to FitTrack?{" "}
            <Link to="/register" className="font-semibold text-[var(--accent-text)] hover:underline">
              Sign up free
            </Link>
          </p>
        </div>

        <div className="text-xs text-[var(--text-tertiary)] flex items-center justify-between">
          <span>FitTrack</span>
          <div className="flex gap-4">
            <Link to="/privacy" className="hover:text-[var(--text-primary)]">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[var(--text-primary)]">
              Terms
            </Link>
          </div>
        </div>
      </div>

      {/* Right: Product Preview Panel (Hidden on phones/tablets) */}
      <div className="hidden lg:flex flex-col justify-center p-12 bg-[var(--bg-surface)] border-l border-[var(--border-default)]">
        <div className="max-w-lg mx-auto w-full space-y-6">
          <div className="space-y-2">
            <Badge variant="accent">Pre-seeded Demo Available</Badge>
            <h2 className="text-2xl font-bold tracking-tight">One place for strength and endurance.</h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Log sets against previous bests, track outdoor runs with split tables, and inspect weekly
              progression without clutter.
            </p>
          </div>

          <div className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Recent Session Snapshots</span>
              <span className="text-xs tabular text-[var(--text-tertiary)]">Last 7 days</span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-default)]">
                <div className="flex items-center gap-3">
                  <Dumbbell size={18} strokeWidth={1.5} className="text-[var(--gym-text)]" />
                  <div>
                    <div className="text-sm font-medium">Upper Push A</div>
                    <div className="text-xs text-[var(--text-secondary)]">Bench 82.5 kg × 6 · 53 min</div>
                  </div>
                </div>
                <Badge variant="gym">11,420 kg</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-default)]">
                <div className="flex items-center gap-3">
                  <Footprints size={18} strokeWidth={1.5} className="text-[var(--run-text)]" />
                  <div>
                    <div className="text-sm font-medium">Tempo Circuit</div>
                    <div className="text-xs text-[var(--text-secondary)]">26:24 · 5:02 /km</div>
                  </div>
                </div>
                <Badge variant="run">5.24 km</Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
