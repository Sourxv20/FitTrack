import { authService } from "../../services/authService";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, User, AlertCircle, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { Logo } from "../../components/Logo";
import { SpatialCard } from "../../components/SpatialCard";
import { ThreeSceneBackground } from "../../components/ThreeSceneBackground";

export const Register: React.FC = () => {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { user, register, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim().replace(/^@/, "").toLowerCase();
    if (!cleanUser || cleanUser.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 10) {
      setError("Password must be at least 10 characters for security.");
      return;
    }

    setLoading(true);

    try {
      if (!sent) {
        const result = await authService.send(email, "register");
        setSent(result.local ? "Check the local server console." : "Check your email for a code.");
        return;
      }
      await register(name, cleanUser, email, password, confirmPassword,code);
      showToast("Account created successfully! Welcome to FitTrack.", "success");
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please check your information.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="classic-auth relative min-h-screen bg-[#080D1A] text-white flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-['Inter'] overflow-hidden selection:bg-[#FF6B4A] selection:text-white">
      {/* 1. 3D WebGL Three.js Particle and Wireframe Scene */}
      <ThreeSceneBackground />
      <div className="lane-art" aria-hidden="true" />

      {/* 2. Cinematic Athletic Background Photo with Multi-Stop Dark Vignette */}
      <div
        className="fixed inset-0 pointer-events-none bg-cover bg-center filter brightness-[0.22] contrast-[1.25] saturate-[1.2] -z-10"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=2070&auto=format&fit=crop')"
        }}
      />
      <div
        className="fixed inset-0 pointer-events-none -z-10"
        style={{
          background: "radial-gradient(circle at 50% 40%, rgba(8, 13, 26, 0.35) 0%, rgba(8, 13, 26, 0.85) 60%, #080D1A 100%)"
        }}
      />

      {/* 3D Floating Telemetry Badges (Desktop) */}
      <div className="hidden lg:block fixed left-10 top-24 pointer-events-none animate-float-slow z-10">
        <div className="spatial-pill px-4 py-2 flex items-center gap-2.5 text-xs font-bold text-white shadow-2xl">
          <span className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_purple]" />
          <span>⚡ Personalized Athlete Handle</span>
        </div>
      </div>

      <div className="hidden lg:block fixed right-10 top-28 pointer-events-none animate-float-reverse z-10">
        <div className="spatial-pill px-4 py-2 flex items-center gap-2.5 text-xs font-bold text-white shadow-2xl">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_emerald]" />
          <span>Verified email</span>
        </div>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex flex-col items-center mb-3 group">
          <Logo size="lg" animated={true} />
        </Link>
        <h1 className="text-3xl font-black tracking-tight text-white font-['Plus_Jakarta_Sans'] flex items-center justify-center">
          <span>Join FIT</span>
          <span className="text-sky-400">TRACK</span>
        </h1>
        <p className="mt-1 text-xs font-bold text-slate-400 uppercase tracking-widest">
          Train Smarter • Run Stronger
        </p>
      </div>

      <div className="relative z-10 mt-7 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <SpatialCard glowColor="purple" depth="md">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="spatial-glass py-8 px-6 sm:px-10 shadow-2xl rounded-[32px]"
          >
          {user && (
            <div className="mb-6 p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Signed in as</span>
                <span className="font-bold text-white">{user.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="px-3 py-1.5 rounded-full bg-[#FF6B4A] hover:bg-[#FA5A36] text-white font-extrabold text-[11px] uppercase transition-all"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    showToast("Signed out successfully", "info");
                  }}
                  className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-slate-300 hover:text-rose-400 text-[11px] font-bold transition-all cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-3 text-rose-300 text-xs">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <User size={17} />
                </div>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sourav Pandey"
                  className="w-full pl-10 pr-4 py-3 bg-slate-900/80 border border-white/10 rounded-2xl text-sm focus:border-[#FF6B4A] focus:ring-1 focus:ring-[#FF6B4A] focus:outline-none text-white placeholder-slate-500 transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                <span>Athlete Username</span>
                {username && (
                  <span className="text-[11px] text-[#FF6B4A] lowercase font-mono">
                    @{username.replace(/^@/, "")}
                  </span>
                )}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 font-mono font-bold text-sm">
                  @
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-zA-Z0-9_]/g, ""))}
                  placeholder="iron_lifter"
                  className="w-full pl-8 pr-4 py-3 bg-slate-900/80 border border-white/10 rounded-2xl text-sm focus:border-[#FF6B4A] focus:ring-1 focus:ring-[#FF6B4A] focus:outline-none text-white placeholder-slate-500 transition-all font-mono"
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                Your unique handle used across the app and for signing in.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail size={17} />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {setEmail(e.target.value); setSent(""); setCode("");}}
                  placeholder="athlete@fittrack.com"
                  className="w-full pl-10 pr-4 py-3 bg-slate-900/80 border border-white/10 rounded-2xl text-sm focus:border-[#FF6B4A] focus:ring-1 focus:ring-[#FF6B4A] focus:outline-none text-white placeholder-slate-500 transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock size={17} />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 10 characters"
                  className="w-full pl-10 pr-10 py-3 bg-slate-900/80 border border-white/10 rounded-2xl text-sm focus:border-[#FF6B4A] focus:ring-1 focus:ring-[#FF6B4A] focus:outline-none text-white placeholder-slate-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock size={17} />
                </div>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-10 py-3 bg-slate-900/80 border border-white/10 rounded-2xl text-sm focus:border-[#FF6B4A] focus:ring-1 focus:ring-[#FF6B4A] focus:outline-none text-white placeholder-slate-500 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {sent && (<label className="block text-sm text-slate-300">{sent}<input aria-label="Verification code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{8}" placeholder="8-digit code" value={code} onChange={e=>setCode(e.target.value)} className="block w-full mt-2 px-4 py-3 rounded-2xl bg-slate-900/80 border border-white/10 text-white" /></label>)}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-[#FF6B4A] hover:bg-[#FA5A36] active:scale-[0.99] text-white font-black text-sm rounded-2xl shadow-lg shadow-[#FF6B4A]/25 transition-all cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>{sent ? "Verify and Create Account" : "Create FitTrack Account"}</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="font-bold text-[#FF6B4A] hover:underline">
              Sign in
            </Link>
          </div>
        </motion.div>
        </SpatialCard>

        <p className="mt-8 text-center text-xs text-slate-500 font-medium">
          FitTrack Athletic Systems • Developed by <span className="text-slate-300 font-bold">Sourav Pandey</span>
        </p>
      </div>
    </div>
  );
};
