import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Dumbbell, Footprints, TrendingUp, ChevronDown, ArrowRight, Check, Timer, MapPin } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { Logo } from "../../components/Logo";
import { Button, Badge } from "../../components/ui";

const faqs = [
  {
    q: "How does the live demo work?",
    a: "Clicking Try the live demo signs you into an isolated sample athlete session populated with six weeks of realistic gym workouts, runs, and body metrics. Any sets or runs you log in demo mode stay inside your browser session and never alter other visitors' data.",
  },
  {
    q: "How accurate is browser GPS run tracking?",
    a: "FitTrack filters out GPS points with accuracy worse than 30 metres and discards speed spikes above 34 km/h before computing Haversine distance. Because mobile browsers pause background tabs when a screen locks, FitTrack requests a Screen Wake Lock during active runs; for multi-hour runs with a locked screen in your pocket, use a dedicated GPS watch or mobile app.",
  },
  {
    q: "How are estimated one-rep max (e1RM) and personal records computed?",
    a: "Estimated 1RM uses the Epley formula: weight × (1 + reps / 30), returning exact weight for single-rep sets. Whenever a completed working set exceeds your previous best weight, reps at that load, or estimated 1RM, FitTrack flags it with a PR badge.",
  },
  {
    q: "Can I export my workouts and GPS routes?",
    a: "Yes. You can download your workouts and runs as CSV, JSON, or GPX files from Progress and Profile at any time.",
  },
];

export const Landing: React.FC = () => {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleTryDemo = async () => {
    setDemoLoading(true);
    try {
      await demoLogin();
      navigate("/dashboard");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Slim Top Navigation */}
      <header className="sticky top-0 z-30 bg-[var(--bg-base)]/95 border-b border-[var(--border-default)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="FitTrack Home">
            <Logo size="md" showText />
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]"
          >
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text-primary)]">
              How it works
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-2"
            >
              Log in
            </Link>
            <Button variant="primary" size="md" loading={demoLoading} onClick={handleTryDemo}>
              Try the live demo
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Asymmetric Two-Column Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="gym" icon={<Dumbbell size={12} strokeWidth={1.5} />}>
                  Strength
                </Badge>
                <Badge variant="run" icon={<Footprints size={12} strokeWidth={1.5} />}>
                  GPS Running
                </Badge>
                <Badge variant="default" icon={<TrendingUp size={12} strokeWidth={1.5} />}>
                  Field tests
                </Badge>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-[var(--text-primary)]">
                Train Smarter. Run Stronger. Perform Better.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
                Plan your training week, log every set, and track GPS splits. Test your speed and endurance with
                sprint timing, beep tests and Yo-Yo drills.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  loading={demoLoading}
                  onClick={handleTryDemo}
                  rightIcon={<ArrowRight size={16} strokeWidth={1.5} />}
                >
                  Try the live demo
                </Button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-11 px-5 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-default)] hover:border-[var(--border-hover)] text-sm font-medium text-[var(--text-primary)]"
                >
                  Sign in
                </Link>
              </div>
            </div>

            {/* Real Product UI Frame: Dashboard + Live Workout Phone Mock */}
            <div className="lg:col-span-6">
              <div className="relative bg-[var(--bg-surface)] border border-[var(--border-hover)] rounded-[16px] p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                  <div>
                    <div className="text-xs font-medium text-[var(--text-secondary)]">
                      Weekly Training Summary
                    </div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">Alex Mercer · Week 49</div>
                  </div>
                  <Badge variant="accent">4 day streak</Badge>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[12px] p-3">
                    <div className="text-xs text-[var(--text-secondary)]">Lifted Volume</div>
                    <div className="text-2xl font-bold font-metric tabular text-[var(--gym-text)] mt-1">
                      18,420 kg
                    </div>
                    <div className="text-[11px] text-[var(--status-success)] tabular mt-0.5">+6.8% vs prev</div>
                  </div>
                  <div className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[12px] p-3">
                    <div className="text-xs text-[var(--text-secondary)]">Run Distance</div>
                    <div className="text-2xl font-bold font-metric tabular text-[var(--run-text)] mt-1">
                      24.6 km
                    </div>
                    <div className="text-[11px] text-[var(--status-success)] tabular mt-0.5">+3.1 km</div>
                  </div>
                  <div className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[12px] p-3">
                    <div className="text-xs text-[var(--text-secondary)]">Avg Pace</div>
                    <div className="text-2xl font-bold font-metric tabular text-[var(--text-primary)] mt-1">
                      5:04 /km
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] tabular mt-0.5">3 runs</div>
                  </div>
                </div>

                {/* Embedded Phone Frame: Live Workout Sets Table */}
                <div className="bg-[var(--bg-raised)] border border-[var(--border-default)] rounded-[12px] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Dumbbell size={16} strokeWidth={1.5} className="text-[var(--gym-text)]" />
                      <span className="text-sm font-semibold">Barbell Bench Press</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium tabular text-[var(--accent-text)]">
                      <Timer size={13} strokeWidth={1.5} />
                      Rest 01:12
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--border-default)] text-xs tabular">
                    <div className="grid grid-cols-4 py-1.5 text-[var(--text-tertiary)] font-medium">
                      <span>Set</span>
                      <span>Previous</span>
                      <span>Load × Reps</span>
                      <span className="text-right">Status</span>
                    </div>
                    <div className="grid grid-cols-4 py-2 items-center">
                      <span className="font-medium">1</span>
                      <span className="text-[var(--text-secondary)]">77.5 × 8</span>
                      <span>77.5 kg × 8</span>
                      <span className="text-right text-[var(--status-success)] font-medium">Done</span>
                    </div>
                    <div className="grid grid-cols-4 py-2 items-center">
                      <span className="font-medium">2</span>
                      <span className="text-[var(--text-secondary)]">80 × 6</span>
                      <span>82.5 kg × 6</span>
                      <span className="text-right font-semibold text-[var(--accent-text)]">PR</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three Alternating Feature Rows */}
        <section
          id="features"
          className="border-t border-[var(--border-default)] bg-[var(--bg-surface)]/40 py-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
            {/* Row 1: Gym */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <Badge variant="gym" icon={<Dumbbell size={12} strokeWidth={1.5} />}>
                  Gym Logging
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Structured sets, automatic rest clocks, and PR detection.
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Start from an empty session or a saved routine, compare every set against your previous weight
                  and reps, and never lose an active workout on page reload.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-primary)]">
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--gym-text)] shrink-0" />
                    <span>150+ searchable exercises plus custom exercise creation</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--gym-text)] shrink-0" />
                    <span>Epley estimated 1RM calculation and instant PR flags</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--gym-text)] shrink-0" />
                    <span>Save any completed session as a reusable template</span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Upper Push A · Active Session</span>
                  <span className="text-xs font-medium tabular text-[var(--text-secondary)]">42:18 elapsed</span>
                </div>
                <div className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[8px] overflow-hidden">
                  <div className="grid grid-cols-5 px-3 py-2 text-xs font-medium text-[var(--text-tertiary)] border-b border-[var(--border-default)]">
                    <span>Set</span>
                    <span>Previous</span>
                    <span>kg</span>
                    <span>Reps</span>
                    <span className="text-right">Done</span>
                  </div>
                  {[
                    { set: 1, prev: "102.5 × 5", kg: "105", reps: "5", pr: false },
                    { set: 2, prev: "107.5 × 5", kg: "110", reps: "5", pr: false },
                    { set: 3, prev: "110 × 4", kg: "112.5", reps: "5", pr: true },
                  ].map((r) => (
                    <div
                      key={r.set}
                      className="grid grid-cols-5 px-3 py-2.5 text-sm tabular items-center border-b border-[var(--border-default)] last:border-b-0"
                    >
                      <span className="font-medium">{r.set}</span>
                      <span className="text-xs text-[var(--text-secondary)]">{r.prev}</span>
                      <span>{r.kg}</span>
                      <span>{r.reps}</span>
                      <span className="text-right">
                        {r.pr ? <Badge variant="accent">PR</Badge> : <Badge variant="success">Done</Badge>}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2: Running (Alternating side) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 lg:order-1 order-2 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin size={16} strokeWidth={1.5} className="text-[var(--run-text)]" />
                    <span className="text-sm font-semibold">5.24 km Tempo Run</span>
                  </div>
                  <Badge variant="success">GPS Locked (±6m)</Badge>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[8px] p-4">
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">Distance</div>
                    <div className="text-3xl font-bold font-metric tabular text-[var(--run-text)]">5.24 km</div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">Duration</div>
                    <div className="text-3xl font-bold font-metric tabular">26:24</div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--text-secondary)]">Avg Pace</div>
                    <div className="text-3xl font-bold font-metric tabular">5:02 /km</div>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-2 text-xs tabular text-center">
                  {[
                    { km: "km 1", pace: "5:14" },
                    { km: "km 2", pace: "5:08" },
                    { km: "km 3", pace: "5:02" },
                    { km: "km 4", pace: "4:56" },
                    { km: "km 5", pace: "4:49" },
                  ].map((s) => (
                    <div
                      key={s.km}
                      className="p-2 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-default)]"
                    >
                      <div className="text-[var(--text-tertiary)]">{s.km}</div>
                      <div className="font-semibold mt-0.5">{s.pace}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 lg:order-2 order-1 space-y-4">
                <Badge variant="run" icon={<Footprints size={12} strokeWidth={1.5} />}>
                  GPS Running
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Live route tracking, accuracy filtering, and kilometre splits.
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Filter noisy GPS jumps over 30 m accuracy, calculate Haversine distance, keep your screen awake
                  during runs, and inspect per-kilometre pace curves afterward.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-primary)]">
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--run-text)] shrink-0" />
                    <span>Screen Wake Lock + IndexedDB crash-safe autosave</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--run-text)] shrink-0" />
                    <span>Easy, Tempo, Intervals, Long run modes + Yo-Yo IR1 test</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--run-text)] shrink-0" />
                    <span>Dark and light interactive maps with GPX export</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Row 3: Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <Badge variant="accent" icon={<TrendingUp size={12} strokeWidth={1.5} />}>
                  Progress Analytics
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Strength and endurance metrics side by side.
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Track estimated 1RM progression, weekly tonnage by muscle group, running personal bests from 1
                  km to half marathon, and body weight against your target.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-primary)]">
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--accent-text)] shrink-0" />
                    <span>7d, 30d, 90d, 1y, and All-time range windows</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--accent-text)] shrink-0" />
                    <span>Deterministic plain-language training trend summaries</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check size={16} strokeWidth={1.5} className="text-[var(--accent-text)] shrink-0" />
                    <span>One-click CSV export for your own spreadsheets</span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-4">
                <div className="text-sm font-semibold">Computed Period Insights</div>
                <div className="space-y-2 text-sm">
                  <div className="p-3 rounded-[8px] bg-[var(--bg-base)] border border-[var(--border-default)] flex items-center justify-between">
                    <span>Barbell Bench Press estimated 1RM</span>
                    <span className="font-semibold tabular text-[var(--gym-text)]">99.0 kg (+5.0 kg in 30d)</span>
                  </div>
                  <div className="p-3 rounded-[8px] bg-[var(--bg-base)] border border-[var(--border-default)] flex items-center justify-between">
                    <span>Fastest 5 km pace</span>
                    <span className="font-semibold tabular text-[var(--run-text)]">5:02 /km (-15 sec/km)</span>
                  </div>
                  <div className="p-3 rounded-[8px] bg-[var(--bg-base)] border border-[var(--border-default)] flex items-center justify-between">
                    <span>Body weight trend</span>
                    <span className="font-semibold tabular text-[var(--status-success)]">
                      74.2 kg (Goal: 72.0 kg)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="space-y-8">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">How it works</h2>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Three steps from setup to measurable strength and pace progression.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  step: "01",
                  title: "Pick a routine or start a run",
                  body: "Launch an empty workout, a saved gym template, or an outdoor GPS run in two taps.",
                },
                {
                  step: "02",
                  title: "Log every set and split",
                  body: "Check off sets to start your rest timer automatically, or keep your screen awake while GPS logs splits.",
                },
                {
                  step: "03",
                  title: "Review trends and export",
                  body: "Inspect estimated 1RM curves, weekly volume, pace trends, and personal records across any time range.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-2"
                >
                  <span className="text-xs font-bold tabular text-[var(--accent-text)]">{item.step}</span>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section
          id="faq"
          className="border-t border-[var(--border-default)] max-w-6xl mx-auto px-4 sm:px-6 py-16"
        >
          <div className="max-w-3xl space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Frequently asked questions</h2>
            <div className="divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-[12px] bg-[var(--bg-surface)] overflow-hidden">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold hover:bg-[var(--bg-raised)] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={16}
                        strokeWidth={1.5}
                        className={`shrink-0 text-[var(--text-secondary)] transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-[var(--text-secondary)] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-default)] py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-3">
            <Logo size="sm" showText />
            <span>Train Smarter. Run Stronger. Perform Better.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="hover:text-[var(--text-primary)]">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[var(--text-primary)]">
              Terms
            </Link>
            <Link to="/design-system" className="hover:text-[var(--text-primary)]">
              Design System
            </Link>
            <a href="mailto:support@fittrack.app" className="hover:text-[var(--text-primary)]">
              support@fittrack.app
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
