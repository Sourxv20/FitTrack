import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Dumbbell,
  Clock,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Play,
  Pause,
  Plus,
  Minus,
  Mail,
  Activity,
  ChartNoAxesCombined,
  Menu,
  X,
  Navigation,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { Wordmark } from "../../components/Wordmark";

const features = [
  {
    name: "Strength training",
    icon: Dumbbell,
    copy: "Log every set, build routines and chase your next personal best.",
    tab: "gym",
  },
  {
    name: "GPS running",
    icon: Navigation,
    copy: "Trace your route and follow your distance, pace and splits.",
    tab: "running",
  },
  {
    name: "Yo-Yo test",
    icon: Activity,
    copy: "Test your endurance with timed 20 m shuttles and audio cues.",
    tab: "yoyo",
  },
  {
    name: "Progress insights",
    icon: ChartNoAxesCombined,
    copy: "See how your strength and speed change week by week.",
    tab: "timeline",
  },
] as const;

const journey = [
  {
    day: "Day 01",
    title: "Set your starting point",
    description:
      "Log a first workout and run a measured route. Record a Yo-Yo IR1 score to compare with future tests.",
    metrics: [
      { label: "Bench press", val: "65 kg" },
      { label: "5 km", val: "27:10" },
      { label: "Yo-Yo IR1", val: "680 m" },
    ],
  },
  {
    day: "Week 02",
    title: "Build a rhythm",
    description: "Repeat your split, compare sets and check your running pace on the same route.",
    metrics: [
      { label: "Bench press", val: "67.5 kg" },
      { label: "5 km", val: "26:50" },
      { label: "Yo-Yo IR1", val: "720 m" },
    ],
  },
  {
    day: "Month 01",
    title: "Compare your splits",
    description:
      "Find your most consistent kilometre and check which exercises have improved since your first session.",
    metrics: [
      { label: "Bench press", val: "70 kg" },
      { label: "5 km", val: "26:00" },
      { label: "Yo-Yo IR1", val: "840 m" },
    ],
  },
  {
    day: "Month 03",
    title: "Choose the next goal",
    description:
      "Review your best lifts and runs, repeat your field test and choose a target for your next training block.",
    metrics: [
      { label: "Bench press", val: "77.5 kg" },
      { label: "5 km", val: "24:45" },
      { label: "Yo-Yo IR1", val: "1,040 m" },
    ],
  },
];

export function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [email, setEmail] = useState("");
  const [section, setSection] = useState("overview");
  useEffect(() => {
    const sections = ["overview", "pillars", "sandbox", "timeline"];
    const scroll = () =>
      setSection(
        sections
          .filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 160)
          .pop() || "overview"
      );
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  // Interactive Live Demo State
  const [activeSandboxTab, setActiveSandboxTab] = useState<"gym" | "running" | "yoyo">("gym");

  // Gym Sandbox State
  const [demoWeight, setDemoWeight] = useState(82.5);
  const [demoReps, setDemoReps] = useState(8);
  const [completedDemoSets, setCompletedDemoSets] = useState<number[]>([1]);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [isResting, setIsResting] = useState(false);

  // Running Sandbox State
  const [isRunningSim, setIsRunningSim] = useState(true);
  const [simDistance, setSimDistance] = useState(3.42);

  // Yo-Yo Sandbox State
  const [yoyoShuttle, setYoyoShuttle] = useState(1);
  const [isYoYoActive, setIsYoYoActive] = useState(false);
  const [shuttlePosition, setShuttlePosition] = useState<"coneA" | "coneB">("coneA");

  // Transformation Timeline State
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  // Rest Timer simulation effect
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (isResting && restSecondsLeft > 0) {
      timer = setInterval(() => {
        setRestSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsResting(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isResting, restSecondsLeft]);

  const triggerRestTimer = () => {
    setRestSecondsLeft(60);
    setIsResting(true);
  };

  // Yo-Yo Shuttle simulation effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activeSandboxTab === "yoyo" && isYoYoActive) {
      interval = setInterval(() => {
        setShuttlePosition((prev) => (prev === "coneA" ? "coneB" : "coneA"));
        setYoyoShuttle((prev) => prev + 1);
      }, 2400);
    }
    return () => clearInterval(interval);
  }, [activeSandboxTab, isYoYoActive]);

  // Running distance progression effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (activeSandboxTab === "running" && isRunningSim) {
      interval = setInterval(() => {
        setSimDistance((prev) => Number((prev + 0.01).toFixed(2)));
      }, 1800);
    }
    return () => clearInterval(interval);
  }, [activeSandboxTab, isRunningSim]);

  const day = journey[selectedDayIndex];
  const links = [
    ["overview", "Overview"],
    ["pillars", "Features"],
    ["sandbox", "Live demo"],
    ["timeline", "Progress"],
  ];
  return (
    <div
      className="ft-landing"
      id="overview"
      onKeyDown={(e) => {
        if (e.key === "Escape") setMenu(false);
      }}
    >
      <header className="ft-header">
        <div className="ft-width">
          <Wordmark />
          <nav aria-label="Introduction" id="intro-links" className={menu ? "is-open" : ""}>
            {links.map(([id, label]) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={section === id ? "location" : undefined}
                onClick={() => setMenu(false)}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ft-actions">
            <Link to="/login">Login</Link>
            <Link className="ft-cta" to={user ? "/dashboard" : "/register"}>
              {user ? "Dashboard" : "Sign up"} <ArrowUpRight size={17} />
            </Link>
            <button
              aria-controls="intro-links"
              aria-expanded={menu}
              aria-label="Toggle menu"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="ft-hero" aria-label="FitTrack introduction">
          <img src="/sprint.jpg" alt="" fetchPriority="high" className="ft-runner" width="1536" height="1024" />
          <div className="ft-width ft-hero-inner">
            <div className="ft-copy">
              <div className="ft-label">
                <i />
                Strength &amp; endurance
              </div>
              <h1>
                Train smarter.
                <br />
                <em>Run stronger.</em>
              </h1>
              <p>
                Track your lifts, map your runs and measure your endurance. One training log for the gym and the
                road.
              </p>
              <div className="ft-buttons">
                <Link className="ft-cta" to={user ? "/dashboard" : "/login"}>
                  {user ? "Open dashboard" : "Get started"}
                  <ArrowRight size={19} />
                </Link>
                <a className="ft-outline" href="#sandbox">
                  <Play size={15} fill="currentColor" />
                  Try live demo
                </a>
              </div>
            </div>
            <a
              href="#sandbox"
              onClick={() => setActiveSandboxTab("running")}
              className="ft-readout"
              aria-label="Explore the GPS running demo"
            >
              <div>
                <span>
                  <Navigation size={14} fill="currentColor" />
                  Outdoor run
                </span>
                <strong>
                  5.24 <small>km</small>
                </strong>
                <p>
                  4:52 /km <b>·</b> 25:30
                </p>
              </div>
              <svg viewBox="0 0 120 80" aria-hidden="true">
                <defs>
                  <pattern
                    id="streets"
                    width="19"
                    height="24"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(23)"
                  >
                    <path d="M0 0H19V24H0Z" stroke="currentColor" opacity=".12" fill="none" />
                  </pattern>
                </defs>
                <rect width="120" height="80" fill="url(#streets)" />
                <path
                  d="M13 60L23 40L35 45L44 24L70 33L87 10L105 17L92 36L95 45L71 65L55 61L43 69L27 63"
                  fill="none"
                  stroke="var(--ember)"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeWidth="3.4"
                />
                <circle cx="13" cy="60" r="4" fill="white" />
                <circle cx="27" cy="63" r="6" fill="var(--ember)" stroke="#fff" strokeWidth="2" />
              </svg>
            </a>
          </div>
        </section>
        <section id="pillars" className="ft-width ft-features" aria-label="Training features">
          {features.map(({ icon: Icon, name, copy, tab }) => (
            <a
              href={tab === "timeline" ? "#timeline" : "#sandbox"}
              key={tab}
              onClick={() => {
                if (tab !== "timeline") setActiveSandboxTab(tab);
              }}
            >
              <div>
                <Icon size={26} strokeWidth={1.9} />
                <ArrowUpRight size={18} />
              </div>
              <h2>{name}</h2>
              <p>{copy}</p>
            </a>
          ))}
        </section>
        <section id="sandbox" className="ft-width ft-lab">
          <div className="ft-lab-intro">
            <div className="ft-label">
              <i />
              Live demo
            </div>
            <h2>
              Try a <em>session.</em>
            </h2>
            <p>
              Adjust a lift, follow a simulated run or start a shuttle test. Explore the tools before you sign
              up.
            </p>
            <div className="ft-tabs">
              {features.slice(0, 3).map(
                ({ name, icon: Icon, tab }) =>
                  tab !== "timeline" && (
                    <button
                      key={tab}
                      aria-pressed={activeSandboxTab === tab}
                      onClick={() => setActiveSandboxTab(tab)}
                    >
                      <Icon size={19} />
                      {name}
                      <ArrowRight size={16} />
                    </button>
                  )
              )}
            </div>
          </div>
          {/* Sandbox Card Surface (Midnight Bento Card) */}
          <div className="ft-console relative overflow-hidden">
            <div
              className="absolute inset-0 bg-cover bg-center filter brightness-[0.18] contrast-[1.2] pointer-events-none"
              style={{
                backgroundImage: "url('/strength.jpg')",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#080D1A]/90 via-[#0B1528]/85 to-[#080D1A]/95 pointer-events-none" />
            <div className="relative z-10">
              {/* TAB 1: GYM OVERLOAD LOGGER */}
              {activeSandboxTab === "gym" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
                    <div>
                      <span className="text-[10px] font-mono text-[#FF6B4A] uppercase tracking-widest block mb-1 font-bold">
                        EXERCISE 01 • CHEST & DELTS
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-white font-['Plus_Jakarta_Sans']">
                        Incline Barbell Bench Press
                      </h3>
                      <span className="text-xs text-slate-400">Target: 3 Sets • 8-10 Reps • RPE 8.5</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={triggerRestTimer}
                        className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                          isResting
                            ? "bg-[#FF6B4A] text-white animate-pulse shadow-md"
                            : "bg-white/10 hover:bg-white/15 text-white"
                        }`}
                      >
                        <Clock size={14} />
                        {isResting ? `Resting: ${restSecondsLeft}s` : "Start 60s Rest"}
                      </button>
                    </div>
                  </div>

                  {/* Set Steppers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-white/5 p-6 rounded-3xl border border-white/10">
                    {/* Weight Stepper */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        Working Weight
                      </span>
                      <div className="flex items-center gap-4">
                        <button
                          aria-label="Decrease weight"
                          onClick={() => setDemoWeight((prev) => Math.max(20, prev - 2.5))}
                          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                        >
                          <Minus size={18} />
                        </button>

                        <div className="font-mono text-3xl font-black text-white">
                          {demoWeight.toFixed(1)} <span className="text-sm font-sans text-slate-400">kg</span>
                        </div>

                        <button
                          aria-label="Increase weight"
                          onClick={() => setDemoWeight((prev) => prev + 2.5)}
                          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>

                    {/* Reps Stepper */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                        Reps Logged
                      </span>
                      <div className="flex items-center gap-4">
                        <button
                          aria-label="Decrease reps"
                          onClick={() => setDemoReps((prev) => Math.max(1, prev - 1))}
                          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                        >
                          <Minus size={18} />
                        </button>

                        <div className="font-mono text-3xl font-black text-white">
                          {demoReps} <span className="text-sm font-sans text-slate-400">reps</span>
                        </div>

                        <button
                          aria-label="Increase reps"
                          onClick={() => setDemoReps((prev) => prev + 1)}
                          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sets Checklist */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Mark sets complete
                    </span>
                    <div className="grid grid-cols-3 gap-3">
                      {[1, 2, 3].map((setNum) => {
                        const isDone = completedDemoSets.includes(setNum);
                        return (
                          <button
                            key={setNum}
                            onClick={() => {
                              if (isDone) {
                                setCompletedDemoSets((prev) => prev.filter((s) => s !== setNum));
                              } else {
                                setCompletedDemoSets((prev) => [...prev, setNum]);
                                triggerRestTimer();
                              }
                            }}
                            className={`p-3.5 rounded-2xl border font-bold text-xs flex items-center justify-between transition-all cursor-pointer ${
                              isDone
                                ? "bg-[#FF6B4A]/20 border-[#FF6B4A] text-[#FF6B4A]"
                                : "bg-white/5 border-white/10 text-slate-300 hover:border-white/20"
                            }`}
                          >
                            <span>SET {setNum}</span>
                            {isDone ? (
                              <CheckCircle2 size={16} className="text-[#FF6B4A]" />
                            ) : (
                              <span className="text-[10px] text-slate-400 uppercase">Tap</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Volume Feedback */}
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10 text-xs">
                    <span className="text-slate-400 font-medium">Total volume</span>
                    <span className="font-mono font-bold text-white">
                      {(completedDemoSets.length * demoWeight * demoReps).toLocaleString()} kg
                    </span>
                  </div>
                </motion.div>
              )}

              {/* TAB 2: SATELLITE GPS RUN */}
              {activeSandboxTab === "running" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between pb-6 border-b border-white/10">
                    <div>
                      <span className="text-[10px] font-mono text-sky-400 uppercase tracking-widest block mb-1 font-bold">
                        REAL-TIME SATELLITE TELEMETRY
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-white font-['Plus_Jakarta_Sans']">
                        Outdoor GPS Route Tracker
                      </h3>
                    </div>

                    <button
                      onClick={() => setIsRunningSim((prev) => !prev)}
                      className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
                        isRunningSim
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-sky-500 text-white"
                      }`}
                    >
                      {isRunningSim ? <Pause size={14} /> : <Play size={14} />}
                      <span>{isRunningSim ? "Pause Simulation" : "Resume Route"}</span>
                    </button>
                  </div>

                  {/* Simulated GPS Map Canvas */}
                  <div className="h-64 rounded-3xl bg-[#060D1A] border border-sky-900/40 relative overflow-hidden flex items-center justify-center p-4">
                    <svg className="w-full h-full text-sky-400" viewBox="0 0 400 180" fill="none">
                      <path
                        d="M 30 140 C 90 120, 120 40, 200 60 C 270 80, 310 160, 370 70"
                        stroke="#0284C7"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="6 4"
                      />
                      <circle cx="370" cy="70" r="7" fill="#FF6B4A" className="animate-ping" />
                      <circle cx="370" cy="70" r="6" fill="#FF6B4A" />
                    </svg>

                    {/* Floating GPS Stats Box */}
                    <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md p-3 rounded-2xl border border-white/10 shadow-sm text-left">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                        Total Distance
                      </span>
                      <div className="text-xl font-black text-white font-['Plus_Jakarta_Sans']">
                        {simDistance.toFixed(2)}{" "}
                        <span className="text-xs font-normal text-slate-400 font-sans">km</span>
                      </div>
                    </div>

                    <div className="absolute bottom-4 right-4 bg-slate-900/80 backdrop-blur-md p-3 rounded-2xl border border-white/10 shadow-sm text-right">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                        Pace
                      </span>
                      <div className="text-xl font-black text-white font-['Plus_Jakarta_Sans']">
                        4:18 <span className="text-xs font-normal text-slate-400 font-sans">/km</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB 3: YO-YO SHUTTLE */}
              {activeSandboxTab === "yoyo" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between pb-6 border-b border-white/10">
                    <div>
                      <span className="text-[10px] font-mono text-[#FF6B4A] uppercase tracking-widest block mb-1 font-bold">
                        OFFICIAL BANGSBO PROTOCOL
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-white font-['Plus_Jakarta_Sans']">
                        20m Intermittent Recovery Test
                      </h3>
                    </div>

                    <button
                      onClick={() => setIsYoYoActive(!isYoYoActive)}
                      className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
                        isYoYoActive
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                          : "bg-[#FF6B4A] text-white"
                      }`}
                    >
                      {isYoYoActive ? <Pause size={14} /> : <Play size={14} />}
                      <span>{isYoYoActive ? "Halt Shuttle" : "Start Beep Test"}</span>
                    </button>
                  </div>

                  {/* Shuttle Track Visualizer */}
                  <div className="bg-white/5 p-6 rounded-3xl border border-white/10">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-4">
                      <span>CONE A (0m)</span>
                      <span className="text-[#FF6B4A]">SHUTTLE #{yoyoShuttle}</span>
                      <span>CONE B (20m)</span>
                    </div>

                    <div className="h-4 bg-slate-800 rounded-full relative overflow-hidden">
                      <motion.div
                        animate={{ left: shuttlePosition === "coneA" ? "5%" : "90%" }}
                        transition={{ duration: 2.2, ease: "easeInOut" }}
                        className="absolute top-0 bottom-0 w-8 bg-[#FF6B4A] rounded-full shadow-md"
                      />
                    </div>

                    <div className="flex justify-between items-center mt-6 text-xs text-slate-400">
                      <span>
                        Current Speed: <strong className="text-white">14.5 km/h</strong>
                      </span>
                      <span>
                        Cumulative Distance:{" "}
                        <strong className="text-white">{(yoyoShuttle * 40).toLocaleString()} meters</strong>
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </section>
        <section id="timeline" className="ft-width ft-journey">
          <div className="ft-label">
            <i />
            Sample training log
          </div>
          <h2>
            See your <em>progress.</em>
          </h2>
          <div className="ft-days">
            {journey.map((d, i) => (
              <button key={d.day} aria-pressed={selectedDayIndex === i} onClick={() => setSelectedDayIndex(i)}>
                {d.day}
              </button>
            ))}
          </div>
          <div className="ft-stage" aria-live="polite">
            <div>
              <h3>{day.title}</h3>
              <p>{day.description}</p>
            </div>
            <dl>
              {day.metrics.map(({ label, val }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        <section className="ft-width ft-finish">
          <h2>
            Ready to <em>train?</em>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate("/login", { state: { email: email.trim() } });
            }}
          >
            <Mail size={19} />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              aria-label="Email address"
              autoComplete="email"
              placeholder="Enter your email address to start..."
            />
            <button type="submit" className="ft-cta">
              Continue to Login <ArrowRight size={17} />
            </button>
          </form>
        </section>
      </main>
      <footer className="ft-width ft-footer">
        <Wordmark />
        <span>© {new Date().getFullYear()} FitTrack · Developed by Sourav Pandey</span>
        <a href="#overview">Back to top ↑</a>
      </footer>
    </div>
  );
}
export default Landing;
