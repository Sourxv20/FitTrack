import { AuthFrame } from "./AuthFrame";
import { authService } from "../../services/authService";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, CheckCircle2 } from "lucide-react";

export const ForgotPassword: React.FC = () => {
  const [code, setCode] = useState("");
  const [sent, setSent] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!sent) {
        const result = await authService.send(email, "reset");
        setSent(result.local ? "Check the local server console." : "Check your email for a code.");
      } else {
        await authService.reset(email, code, password);
        navigate("/login", { state: { email } });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="Reset" accent="password.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5"
          >
            Your registered email
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Mail size={17} />
            </div>
            <input
              id="auth-email"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSent("");
                setCode("");
              }}
              placeholder="athlete@fittrack.com"
              className="w-full pl-10 pr-4 py-3 bg-slate-900/80 border border-white/10 rounded-2xl text-sm focus:border-[#FF6B4A] focus:ring-1 focus:ring-[#FF6B4A] focus:outline-none text-white placeholder-slate-500 transition-all font-medium"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
        {sent && (
          <>
            <label className="block text-sm text-slate-300">
              {sent}
              <input
                aria-label="Verification code"
                required
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{8}"
                placeholder="8-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="block w-full mt-2 px-4 py-3 rounded-2xl bg-slate-900/80 border border-white/10 text-white"
              />
            </label>
            <input
              aria-label="New password"
              type="password"
              autoComplete="new-password"
              minLength={10}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (10+ characters)"
              className="w-full px-4 py-3 rounded-2xl bg-slate-900 border border-white/10 text-white"
            />
          </>
        )}
        <button
          disabled={busy}
          type="submit"
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#FF6B4A] hover:bg-[#FA5A36] text-white font-black text-sm rounded-2xl shadow-lg shadow-[#FF6B4A]/25 transition-all cursor-pointer"
        >
          {sent ? "Reset Password" : "Send Reset Code"}
        </button>

        <div className="text-center pt-2">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>
      </form>
    </AuthFrame>
  );
};
