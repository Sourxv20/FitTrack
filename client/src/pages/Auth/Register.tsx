import { CloudStatus } from "./CloudStatus";
import { authService } from "../../services/authService";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, AlertCircle, Check } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { Logo } from "../../components/Logo";
import { Button, Input } from "../../components/ui";

export const Register: React.FC = () => {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [code, setCode] = useState(""),
    [sent, setSent] = useState("");
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim().replace(/^@/, "").toLowerCase();
    if (name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (cleanUser.length < 3 || !/^[a-zA-Z0-9_]+$/.test(cleanUser)) {
      setError("Username must be at least 3 characters (letters, numbers, underscores).");
      return;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (!sent) {
        const result = await authService.send(email, "register");
        setSent(result.local ? "Use the code printed by the local server." : "Check your inbox for a code.");
        return;
      }
      await register(name.trim(), cleanUser, email.trim(), password, confirmPassword, code);
      showToast("Account created. Welcome to FitTrack.", "success");
      navigate("/dashboard?welcome=1");
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-2">
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="FitTrack Home">
            <Logo size="md" showText />
          </Link>
          <Link
            to="/login"
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Sign in
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Save your routines, gym history, and GPS runs to your profile.
            </p>
          </div>

          <CloudStatus />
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                type="text"
                placeholder="Jordan Lee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                label="Username"
                type="text"
                placeholder="jordan_run"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <Input
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="jordan@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSent("");
              }}
              required
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimum 10 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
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

            <Input
              label="Confirm Password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            {sent && (
              <>
                <p className="text-sm">{sent}</p>
                <Input
                  label="8-digit code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <button className="ft-link" type="button" onClick={() => setSent("")}>
                  Request another code
                </button>
              </>
            )}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              rightIcon={<ArrowRight size={16} strokeWidth={1.5} />}
            >
              {sent ? "Verify & create account" : "Send verification code"}
            </Button>
          </form>

          <p className="text-xs text-center text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[var(--accent-text)] hover:underline">
              Sign in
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

      <div className="hidden lg:flex flex-col justify-center p-12 bg-[var(--bg-surface)] border-l border-[var(--border-default)]">
        <div className="max-w-md mx-auto space-y-5">
          <h2 className="text-2xl font-bold tracking-tight">Included in every FitTrack account</h2>
          <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
            <li className="flex items-start gap-3">
              <Check size={16} strokeWidth={1.5} className="text-[var(--accent-text)] mt-0.5 shrink-0" />
              <span>Full 150+ exercise catalog, custom routines, and automatic rest timers.</span>
            </li>
            <li className="flex items-start gap-3">
              <Check size={16} strokeWidth={1.5} className="text-[var(--accent-text)] mt-0.5 shrink-0" />
              <span>Outdoor GPS run tracking with kilometre splits and Wake Lock protection.</span>
            </li>
            <li className="flex items-start gap-3">
              <Check size={16} strokeWidth={1.5} className="text-[var(--accent-text)] mt-0.5 shrink-0" />
              <span>Estimated 1RM charts, PR history, and CSV / GPX data portability.</span>
            </li>
          </ul>
        </div>
      </div>
    </main>
  );
};
