import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { nativeGPS } from "./nativeGPS";
import { RunMap } from "./RunMap";
import { useRunTracker } from "./useRunTracker";
import confetti from "canvas-confetti";
import {
  Play,
  Pause,
  RotateCcw,
  Square,
  Navigation,
  ArrowRight,
  ShieldCheck,
  Trash2,
  ChevronRight,
  Footprints,
  Zap,
} from "lucide-react";
import { runService } from "../../services/workoutService";
import { Run } from "../../types";
import { formatDuration, formatPace } from "../../utils/formatters";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { Modal } from "../../components/Modal";
import { YoYoTest } from "./YoYoTest";

interface LocationPreset {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  description: string;
}

const RUNNING_PRESETS: LocationPreset[] = [
  {
    id: "delhi",
    name: "India Gate Loop",
    city: "New Delhi, India",
    lat: 28.6129,
    lng: 77.2295,
    description: "Kartavya Path boulevard perimeter",
  },
  {
    id: "mumbai",
    name: "Marine Drive",
    city: "Mumbai, India",
    lat: 18.9431,
    lng: 72.8231,
    description: "Queen's Necklace seaside promenade",
  },
  {
    id: "nyc",
    name: "Central Park Loop",
    city: "New York, USA",
    lat: 40.785091,
    lng: -73.968285,
    description: "Jacqueline Kennedy Reservoir loop",
  },
  {
    id: "london",
    name: "Hyde Park Circuit",
    city: "London, UK",
    lat: 51.507268,
    lng: -0.16573,
    description: "Serpentine waterside route",
  },
  {
    id: "sf",
    name: "Golden Gate Shoreline",
    city: "San Francisco, USA",
    lat: 37.8085,
    lng: -122.4744,
    description: "Crissy Field bay trail",
  },
];

export const Running: React.FC = () => {
  // Activity Mode Selector: "gps" | "yoyo"
  const [activityMode, setActivityMode] = useState<"gps" | "yoyo">("gps");

  const {
    isRunning,
    isPaused,
    isSimulating,
    elapsedSeconds,
    distanceKm,
    routePoints,
    gpsStatus,
    gpsAccuracy,
    currentCoords,
    isLocating,
    hadGap,
    keepAwake,
    setKeepAwake,
    awake,
    reset: handleResetRun,
    startGPS,
    simulate,
    togglePause: handleTogglePause,
    finish,
  } = useRunTracker();
  const [presetId, setPresetId] = useState(RUNNING_PRESETS[0].id);
  const preset = RUNNING_PRESETS.find((p) => p.id === presetId) ?? RUNNING_PRESETS[0];
  const center = currentCoords ?? preset;
  const canSave = distanceKm > 0 && elapsedSeconds > 0;
  const handleStartRun = () => startGPS();
  const handleStartSimulation = () => simulate(center);
  // Modals & History
  const [showFinishConfirm, setShowFinishConfirm] = useState<boolean>(false);
  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);
  const [savedRuns, setSavedRuns] = useState<Run[]>([]);
  const [selectedRunDetail, setSelectedRunDetail] = useState<Run | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const { showToast } = useToast();
  const { user } = useAuth();

  // Load Run History
  useEffect(() => {
    const loadRuns = async () => {
      try {
        const res = await runService.getRuns();
        setSavedRuns(Array.isArray(res) ? res : []);
      } catch (err) {
        console.error("Failed to load run history:", err);
        setSavedRuns([]);
      }
    };
    loadRuns();
  }, []);

  // Finish Run flow
  const handleFinishPrompt = () => {
    setShowFinishConfirm(true);
  };

  const handleConfirmFinish = () => {
    setShowFinishConfirm(false);
    finish();
    setShowSummaryModal(true);

    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    } catch {
      // ignore
    }
  };

  // Save Run to Database
  const handleSaveRun = async () => {
    setSaving(true);
    try {
      const userWeight = user?.profile?.weight || 72;
      const calories = Math.round(distanceKm * userWeight * 1.036);
      const pace = formatPace(elapsedSeconds, distanceKm);

      const saved = await runService.saveRun({
        durationSeconds: elapsedSeconds,
        distanceKm,
        avgPace: pace,
        caloriesBurned: calories,
        simulated: isSimulating,
        notes: isSimulating ? "Simulated run." : "Completed outdoor GPS run.",
        routePoints,
      });

      showToast(saved.message, "success");
      handleResetRun();
      setShowSummaryModal(false);

      // Refresh runs list
      const res = await runService.getRuns();
      setSavedRuns(Array.isArray(res) ? res : []);
    } catch (err: any) {
      showToast(err.message || "Failed to save run.", "error");
    } finally {
      setSaving(false);
    }
  };

  const openRunDetail = async (run: Run) => {
    try {
      setSelectedRunDetail(run.routePoints?.length ? run : await runService.getRunById(run.id));
    } catch {
      showToast("Could not load this route. Please retry.", "error");
    }
  };
  const currentPace = formatPace(elapsedSeconds, distanceKm);
  const userWeight = user?.profile?.weight || 72;
  const currentCalories = Math.round(distanceKm * userWeight * 1.036);

  return (
    <div className="space-y-6">
      {/* Page Header & Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            RUNNING & ENDURANCE SYSTEM
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-['Plus_Jakarta_Sans'] mt-0.5">
            {activityMode === "gps" ? "Real GPS Running Tracker" : "Yo-Yo Intermittent Recovery Test"}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            {activityMode === "gps"
              ? "Track your distance, pace and route with live GPS."
              : "Standardized 20m shuttle recovery assessment (Yo-Yo IR1) with synchronized audio cues & recovery intervals."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Activity Mode Selector Tabs (GPS Run vs. Yo-Yo Test) */}
          <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <button
              onClick={() => {
                setActivityMode("gps");
              }}
              className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                activityMode === "gps"
                  ? "text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {activityMode === "gps" && (
                <motion.div
                  layoutId="runningActivityTabGlider"
                  className="absolute inset-0 bg-[#FF6B4A] rounded-xl shadow-md shadow-[#FF6B4A]/25"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <Footprints size={15} />
                <span>GPS Run</span>
              </span>
            </button>

            <button
              onClick={() => setActivityMode("yoyo")}
              className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                activityMode === "yoyo"
                  ? "text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {activityMode === "yoyo" && (
                <motion.div
                  layoutId="runningActivityTabGlider"
                  className="absolute inset-0 bg-emerald-600 rounded-xl shadow-md shadow-emerald-500/25"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <Zap size={15} />
                <span>Yo-Yo Test</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-400/20 text-[10px] font-black uppercase text-emerald-300">
                  IR1
                </span>
              </span>
            </button>
          </div>

          {activityMode === "gps" && !isRunning && (
            <button
              type="button"
              onClick={() => (isLocating ? handleResetRun() : startGPS(true))}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold text-slate-800 dark:text-white disabled:opacity-60"
            >
              <Navigation size={16} className="text-[#FF6B4A]" />
              {isLocating ? "Stop live location" : "Locate Me"}
            </button>
          )}
        </div>
      </div>

      {/* Yo-Yo IR1 Section */}
      {activityMode === "yoyo" && <YoYoTest />}

      {/* GPS Running Section (hidden when in Yo-Yo mode to preserve Leaflet map state) */}
      <div className={activityMode === "gps" ? "space-y-6" : "hidden"}>
        {/* Main Running Dashboard Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
          {/* Large Timer Display */}
          <div className="text-center mb-6">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 block mb-1">
              ELAPSED TIME
            </span>
            <div className="text-5xl sm:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white font-mono font-['Plus_Jakarta_Sans']">
              {formatDuration(elapsedSeconds, true)}
            </div>
            {isSimulating && isRunning && (
              <div className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-100 dark:bg-cyan-950/60 border border-cyan-300 dark:border-cyan-800 text-cyan-700 dark:text-cyan-400 text-xs font-mono font-bold">
                <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping" />
                <span>LIVE GPS SIMULATION ACTIVE • DRAWING REAL-TIME ROUTE</span>
              </div>
            )}
            {isPaused && (
              <span className="inline-block mt-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 text-xs font-bold uppercase tracking-wider animate-pulse">
                RUN PAUSED
              </span>
            )}
          </div>

          {/* 3 Core Running Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {/* Distance */}
            <motion.div
              whileHover={{ y: -3 }}
              className="spatial-glass p-4 sm:p-5 rounded-2xl text-center transition-all hover:border-cyan-500/40"
            >
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Distance
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-cyan-400 font-mono">
                {distanceKm.toFixed(2)}
              </div>
              <span className="text-xs font-bold text-slate-400">
                Kilometers
                {distanceKm > 0 && distanceKm < 0.1 ? " · " + Math.round(distanceKm * 1000) + " m" : ""}
              </span>
            </motion.div>

            {/* Pace */}
            <motion.div
              whileHover={{ y: -3 }}
              className="spatial-glass p-4 sm:p-5 rounded-2xl text-center transition-all hover:border-purple-500/40"
            >
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Pace
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-white font-mono">
                {currentPace.replace(" /km", "")}
              </div>
              <span className="text-xs font-bold text-slate-400">/ km</span>
            </motion.div>

            {/* Calories */}
            <motion.div
              whileHover={{ y: -3 }}
              className="spatial-glass p-4 sm:p-5 rounded-2xl text-center transition-all hover:border-[#FF6B4A]/40"
            >
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Estimated Burn
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-[#FF6B4A] font-mono">
                {currentCalories}
              </div>
              <span className="text-xs font-bold text-slate-400">Calories</span>
            </motion.div>
          </div>

          <div className="mb-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="status"
                className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span
                  className={
                    "h-2.5 w-2.5 shrink-0 rounded-full " +
                    (gpsAccuracy && gpsAccuracy <= 30
                      ? "bg-emerald-500"
                      : isSimulating || isPaused || isRunning
                        ? "bg-amber-500"
                        : "bg-slate-400")
                  }
                />
                <span>
                  {gpsStatus}
                  {gpsAccuracy != null && " · ±" + Math.ceil(gpsAccuracy) + " m"}
                </span>
              </div>
              {!isRunning && (
                <select
                  aria-label="Map preview location"
                  value={currentCoords ? "device" : presetId}
                  onChange={(event) => {
                    setPresetId(event.target.value);
                    handleResetRun();
                  }}
                  className="max-w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {currentCoords && <option value="device">My location</option>}
                  {RUNNING_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      Preview · {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {hadGap && (
              <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
                GPS was interrupted. Missing sections are excluded from distance.
              </p>
            )}
            <RunMap
              locate={!isRunning && !isLocating ? () => startGPS(true) : undefined}
              center={center}
              points={routePoints}
              simulated={isSimulating}
              accuracy={gpsAccuracy}
            />
          </div>
          {/* Running Controls */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            {!isRunning ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleStartRun}
                  className="flex items-center justify-center gap-2.5 px-8 py-4 bg-[#FF6B4A] hover:bg-[#FA5A36] active:scale-95 text-white font-black text-sm sm:text-base rounded-2xl shadow-xl shadow-[#FF6B4A]/25 transition-all cursor-pointer"
                >
                  <Play size={18} className="fill-white text-white" />
                  <span>START GPS RUN</span>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleStartSimulation}
                  className="flex items-center justify-center gap-2.5 px-7 py-4 bg-[#0B1528] hover:bg-[#132342] border border-cyan-500/30 hover:border-cyan-400 active:scale-95 text-cyan-400 font-black text-sm sm:text-base rounded-2xl shadow-xl shadow-cyan-950/40 transition-all cursor-pointer"
                >
                  <Zap size={18} className="fill-cyan-400 text-cyan-400" />
                  <span>⚡ SIMULATE RUN (DEMO)</span>
                </motion.button>
              </div>
            ) : (
              <>
                {/* Pause / Resume */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleTogglePause}
                  className={`flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all cursor-pointer ${
                    isPaused
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-amber-500 hover:bg-amber-600 text-white"
                  }`}
                >
                  {isPaused ? <Play size={18} className="fill-white" /> : <Pause size={18} />}
                  <span>{isPaused ? "RESUME RUN" : "PAUSE RUN"}</span>
                </motion.button>

                {/* Finish Run */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleFinishPrompt}
                  className="flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-2xl shadow-md shadow-blue-500/25 transition-all cursor-pointer"
                >
                  <Square size={16} className="fill-white" />
                  <span>FINISH RUN</span>
                </motion.button>

                {/* Reset */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleResetRun}
                  className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
                  title="Reset run"
                >
                  <RotateCcw size={18} />
                </motion.button>
              </>
            )}
          </div>

          {/* Location Privacy Note */}
          <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={16} className="text-emerald-500" />
            <div className="space-y-2 leading-relaxed text-slate-600 dark:text-slate-300">
              {nativeGPS ? (
                <p>
                  Start your run here before locking your phone. FitTrack records in the background until you
                  pause, finish or leave the run screen.
                </p>
              ) : (
                <>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={keepAwake}
                      onChange={(e) => setKeepAwake(e.target.checked)}
                      className="accent-orange-500"
                    />
                    {awake
                      ? "Screen staying awake during this run"
                      : "Keep screen awake while recording when supported"}
                  </label>
                  <p>
                    Keep this tab visible. Browsers can stop GPS when locked or in the background. FitTrack
                    reconnects when you return.
                  </p>
                  <details className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2">
                    <summary className="cursor-pointer font-bold">Record with the screen locked</summary>
                    <p className="my-2">
                      Open the installed FitTrack app, allow precise location and start a GPS run before locking
                      your phone.
                    </p>
                    <div className="flex flex-wrap gap-3 font-semibold underline underline-offset-4">
                      <a href="/FitTrack-Android-test.apk" download>
                        Download Android test APK
                      </a>
                      <a
                        href="https://github.com/Sourxv20/FitTrack/blob/main/MOBILE.md#iphone"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        iPhone setup with Xcode
                      </a>
                    </div>
                  </details>
                </>
              )}
              <p>Saved runs include your route.</p>
            </div>
          </div>
        </div>

        {/* Run History Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Completed Runs ({savedRuns.length})
          </h3>

          {savedRuns.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-400">
              <Footprints size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No runs recorded yet</p>
              <p className="text-xs mt-1">
                Start your first outdoor run and your activity route will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedRuns.map((run) => (
                <div
                  key={run.id}
                  onClick={() => openRunDetail(run)}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {run.simulated ? "Simulated run" : "Outdoor run"}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {new Date(run.startedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                      {run.distanceKm.toFixed(2)}
                    </span>
                    <span className="text-sm font-bold text-slate-500">km</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-[10px] uppercase font-bold block text-slate-400">Time</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                        {formatDuration(run.durationSeconds)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold block text-slate-400">Pace</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
                        {run.avgPace}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold block text-slate-400">Burn</span>
                      <span className="font-semibold text-amber-500 font-mono">{run.caloriesBurned} kcal</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform">
                    <span>View Map Route</span>
                    <ChevronRight size={14} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Finish Run Confirmation Modal */}
      <Modal
        isOpen={showFinishConfirm}
        onClose={() => setShowFinishConfirm(false)}
        title="Finish this run?"
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Are you ready to complete your run and view your distance & route summary?
          </p>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setShowFinishConfirm(false)}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Continue Run
            </button>
            <button
              onClick={handleConfirmFinish}
              className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md"
            >
              Finish Run
            </button>
          </div>
        </div>
      </Modal>

      {/* Run Summary Celebration Modal */}
      <Modal
        isOpen={showSummaryModal}
        onClose={() => {
          if (!saving) {
            setShowSummaryModal(false);
            handleResetRun();
          }
        }}
        title="RUN COMPLETE 🎉"
        maxWidth="max-w-lg"
      >
        <div className="space-y-6 text-center">
          <div>
            <div className="text-4xl font-extrabold text-blue-600 dark:text-blue-400 font-mono">
              {distanceKm.toFixed(2)} km
            </div>
            <p className="text-xs text-slate-400 mt-1">Outstanding run endurance.</p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-left">
            <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Duration</span>
              <p className="text-base font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                {formatDuration(elapsedSeconds)}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Avg Pace</span>
              <p className="text-base font-bold text-slate-900 dark:text-white font-mono mt-0.5">
                {currentPace}
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Calories</span>
              <p className="text-base font-bold text-amber-500 font-mono mt-0.5">{currentCalories} kcal</p>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            {canSave ? (
              <>
                Recorded <strong>{routePoints.length}</strong> {isSimulating ? "simulated" : "GPS"} route
                points.
              </>
            ) : (
              "No movement recorded. Close this summary to try again."
            )}
          </p>

          <button
            onClick={handleSaveRun}
            disabled={saving || !canSave}
            className="disabled:opacity-50 w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2"
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>Save Run to History</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </Modal>

      {/* Past Run Detail Modal with Interactive Route Map */}
      <Modal
        isOpen={!!selectedRunDetail}
        onClose={() => setSelectedRunDetail(null)}
        title={selectedRunDetail ? `${selectedRunDetail.distanceKm.toFixed(2)} km Run Details` : ""}
        maxWidth="max-w-2xl"
      >
        {selectedRunDetail && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Distance</span>
                <p className="text-sm font-bold text-blue-600 font-mono">
                  {selectedRunDetail.distanceKm.toFixed(2)} km
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Duration</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                  {formatDuration(selectedRunDetail.durationSeconds)}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Pace</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                  {selectedRunDetail.avgPace}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Burn</span>
                <p className="text-sm font-bold text-amber-500 font-mono">
                  {selectedRunDetail.caloriesBurned} kcal
                </p>
              </div>
            </div>

            {selectedRunDetail.routePoints?.length ? (
              <RunMap points={selectedRunDetail.routePoints} simulated={selectedRunDetail.simulated} />
            ) : (
              <p className="text-sm text-slate-500">No route was recorded for this run.</p>
            )}

            <div className="flex justify-between items-center pt-2">
              <span className="text-xs text-slate-400">
                Logged on {new Date(selectedRunDetail.startedAt).toLocaleString()}
              </span>
              <button
                onClick={async () => {
                  if (confirm("Delete this run record?")) {
                    await runService.deleteRun(selectedRunDetail.id);
                    showToast("Run deleted.", "info");
                    setSelectedRunDetail(null);
                    const res = await runService.getRuns();
                    setSavedRuns(Array.isArray(res) ? res : []);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors"
              >
                <Trash2 size={14} /> Delete Run
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
