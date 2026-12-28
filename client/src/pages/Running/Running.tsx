import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Play,
  Pause,
  Square,
  Navigation,
  RotateCcw,
  Footprints,
  Trash2,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import { useDraft } from "../../utils/useDraft";
import { RunSettings, RunLive, RunRecap, defaults } from "./RunTools";
import { bestSegments } from "../../utils/metrics";
import { runService } from "../../services/workoutService";
import { Run, RoutePoint } from "../../types";
import { formatDuration } from "../../utils/formatters";
import {
  computeRunSplits,
  convertDistance,
  filterAndMeasureRoute,
  formatPaceFromSec,
  haversineMeters,
  paceSecPerKm,
} from "../../utils/metrics";
import {
  ActiveRunDraft,
  clearActiveRunDraft,
  loadActiveRunDraft,
  saveActiveRunDraft,
} from "../../services/localStore";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
const LazyMap = React.lazy(() =>
  import("../../components/RouteMap")
    .then((m) => ({ default: m.RouteMap }))
    .catch(() => ({ default: () => <div className="ft-panel">Map offline. Tracking continues.</div> }))
);
const RouteMap = (props: React.ComponentProps<typeof LazyMap>) => (
  <React.Suspense fallback={<div className="h-52 ft-panel">Loading map…</div>}>
    <LazyMap {...props} />
  </React.Suspense>
);
const FieldTests = React.lazy(() => import("./FieldTests"));
const YoYoTest = React.lazy(() => import("./YoYoTest").then((m) => ({ default: m.YoYoTest })));
const PaceChart = React.lazy(() => import("./PaceChart"));
import {
  Button,
  Badge,
  SegmentedControl,
  Tabs,
  Toggle,
  Select,
  Input,
  Sheet,
  ProgressRing,
  DataTable,
  SkeletonCard,
  EmptyState,
  ErrorState,
} from "../../components/ui";

type GpsSignalState = "searching" | "ready" | "weak" | "denied";
type RunType = "easy" | "tempo" | "intervals" | "long";

export const Running: React.FC = () => {
  const { user } = useAuth();
  const { units, distUnit, goals } = useUnits();
  const { showToast } = useToast();

  const [activityTab, setActivityTab] = useState<"gps" | "yoyo" | "field">("gps");

  // Pre-run config
  const [runType, setRunType] = useState<RunType>("tempo");
  const [goalDistInput, setGoalDistInput] = useState<string>("5");
  const [options, setOptions] = useState(defaults);
  const autoStopped = useRef(false);
  const segment = useRef(0),
    index = useRef(0);
  const [autoPause, setAutoPause] = useState<boolean>(true);
  const [showLiveMap, setShowLiveMap] = useState<boolean>(true);

  // Active run state
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);

  // GPS Signal & Wake Lock
  const [gpsSignal, setGpsSignal] = useState<GpsSignalState>(() =>
    navigator.geolocation ? "searching" : "denied"
  );
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 28.6129, lng: 77.2295 });
  const [wakeLockNotice, setWakeLockNotice] = useState<string>(
    "Keep your screen on during active runs; mobile browsers pause GPS updates when locked."
  );

  // History, Summary, Drafts
  const [savedRuns, setSavedRuns] = useState<Run[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(true);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [draftRun, setDraftRun] = useState<ActiveRunDraft | null>(null);

  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"recent" | "distance" | "pace">("recent");

  const [postRunSummary, setPostRunSummary] = useState<Run | null>(null);
  const [selectedRunDetail, setSelectedRunDetail] = useState<Run | null>(null);
  const [saving, setSaving] = useState(false);

  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const lastAcceptedPosRef = useRef<RoutePoint | null>(null);
  const lastMovementTimeRef = useRef<number>(0);
  const simStepRef = useRef<number>(0);

  const loadRunsAndDraft = useCallback(async () => {
    setLoadingRuns(true);
    setRunsError(null);
    try {
      const [runs, draft] = await Promise.all([runService.getRuns(), loadActiveRunDraft()]);
      setSavedRuns(Array.isArray(runs) ? runs : []);
      setDraftRun(draft);
    } catch (err: any) {
      setRunsError(err?.message || "Failed to load run history.");
    } finally {
      setLoadingRuns(false);
    }
  }, []);

  useEffect(() => {
    loadRunsAndDraft();
  }, [loadRunsAndDraft]);

  // Request geolocation only on explicit action or when starting run
  const locateUser = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsSignal("denied");
      return;
    }
    setGpsSignal("searching");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        setGpsAccuracy(accuracy);
        setGpsSignal(accuracy <= 30 ? "ready" : "weak");
      },
      (err) => {
        setGpsSignal(err.code === 1 ? "denied" : "weak");
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 15000 }
    );
  }, []);

  // Screen Wake Lock during active runs + visibilitychange re-request
  useEffect(() => {
    const runIsActive = isRunning && !isPaused && !isAutoPaused;

    async function keepAwake() {
      try {
        if ("wakeLock" in navigator && (navigator as any).wakeLock?.request) {
          wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
          setWakeLockNotice("Screen Wake Lock active — keep this page open during your run.");
        } else {
          setWakeLockNotice("Keep screen on during runs; browser GPS stops when locked.");
        }
      } catch {
        setWakeLockNotice("Keep screen on during runs; browser GPS stops when locked.");
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && isRunning && !isPaused) {
        keepAwake();
      }
    };

    if (runIsActive) {
      keepAwake();
      document.addEventListener("visibilitychange", onVisibilityChange);
    } else if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isRunning, isPaused, isAutoPaused]);

  // Elapsed timer
  useEffect(() => {
    if (!isRunning || isPaused || isAutoPaused) return;
    const t = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRunning, isPaused, isAutoPaused]);

  // Real GPS watchPosition when running (non-simulated)
  useEffect(() => {
    if (!isRunning || isPaused || isSimulating) return;
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy, speed } = pos.coords;
        setGpsAccuracy(accuracy);
        setGpsSignal(accuracy <= 30 ? "ready" : "weak");
        setCoords({ lat: latitude, lng: longitude });

        // Filter out points with accuracy worse than 30m
        if (accuracy > 30) return;

        const candidate: RoutePoint = {
          latitude,
          longitude,
          accuracy,
          speed,
          timestamp: pos.timestamp,
          altitude: pos.coords.altitude,
          segment: segment.current,
          pointIndex: index.current++,
        };

        const prev = lastAcceptedPosRef.current;
        if (!prev) {
          lastAcceptedPosRef.current = candidate;
          lastMovementTimeRef.current = Date.now();
          setRoutePoints((p) => [...p, candidate]);
          return;
        }

        const segMeters = haversineMeters(prev.latitude, prev.longitude, latitude, longitude);
        const prevMs = prev.timestamp ? new Date(prev.timestamp).getTime() : pos.timestamp - 1000;
        const dtSec = Math.max(0.5, (pos.timestamp - prevMs) / 1000);
        const speedMps = segMeters / dtSec;

        // Ignore physically impossible GPS spikes (> 9.5 m/s)
        if (speedMps > 9.5) return;

        // Auto-pause check
        if (autoPause && speedMps < 0.4 && segMeters < 2) {
          if (Date.now() - lastMovementTimeRef.current > 8000) {
            if (!autoStopped.current) {
              autoStopped.current = true;
              segment.current++;
            }
            setIsAutoPaused(true);
          }
          return;
        }

        if (segMeters >= 2 && autoStopped.current) {
          autoStopped.current = false;
          lastAcceptedPosRef.current = candidate;
          setRoutePoints((p) => [...p, candidate]);
          setIsAutoPaused(false);
          lastMovementTimeRef.current = Date.now();
          return;
        }
        if (segMeters >= 2) {
          setIsAutoPaused(false);
          lastMovementTimeRef.current = Date.now();
          lastAcceptedPosRef.current = candidate;
          setDistanceMeters((m) => Math.round((m + segMeters) * 10) / 10);
          setRoutePoints((p) => [...p, candidate]);
        }
      },
      (err) => {
        setGpsSignal(err.code === 1 ? "denied" : "weak");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isRunning, isPaused, isSimulating, autoPause]);

  // Indoor Simulation Loop (desktop testing)
  useEffect(() => {
    if (!isRunning || isPaused || !isSimulating) return;
    const t = setInterval(() => {
      simStepRef.current += 1;
      const step = simStepRef.current;
      const angle = step * 0.012;
      const nextLat = 28.6129 + Math.sin(angle) * 0.0022;
      const nextLng = 77.2295 + Math.cos(angle) * 0.0029;
      const pt: RoutePoint = {
        latitude: Number(nextLat.toFixed(6)),
        longitude: Number(nextLng.toFixed(6)),
        accuracy: 5,
        speed: 3.4,
        timestamp: Date.now(),
        pointIndex: index.current++,
        segment: segment.current,
      };
      setCoords({ lat: pt.latitude, lng: pt.longitude });
      setGpsAccuracy(5);
      setGpsSignal("ready");
      const last = lastAcceptedPosRef.current;
      if (last)
        setDistanceMeters((m) => m + haversineMeters(last.latitude, last.longitude, pt.latitude, pt.longitude));
      lastAcceptedPosRef.current = pt;
      setRoutePoints((prev) => [...prev, pt]);
    }, 1000);
    return () => clearInterval(t);
  }, [isRunning, isPaused, isSimulating]);

  useDraft<ActiveRunDraft>(
    isRunning && !saving && !options.privateRoute,
    {
      options,
      runType,
      goalKm: (parseFloat(goalDistInput) || 0) * (units === "imperial" ? 1.609344 : 1),
      elapsedSeconds,
      distanceKm: distanceMeters / 1000,
      routePoints,
      isSimulating,
    },
    saveActiveRunDraft
  );
  const startRun = (simulate: boolean) => {
    if (draftRun && !confirm("Replace your existing run draft?")) return;
    if (draftRun) {
      void clearActiveRunDraft();
      setDraftRun(null);
    }
    autoStopped.current = false;
    setIsSimulating(simulate);
    setIsRunning(true);
    setIsPaused(false);
    setIsAutoPaused(false);
    setElapsedSeconds(0);
    setDistanceMeters(0);
    setRoutePoints([]);
    lastAcceptedPosRef.current = null;
    simStepRef.current = 0;
    index.current = 0;
    segment.current = 0;
    if (!simulate) locateUser();
  };

  const resumeDraftRun = () => {
    if (!draftRun) return;
    setRunType(draftRun.runType);
    setOptions(draftRun.options ?? defaults);
    setGoalDistInput(String(convertDistance(draftRun.goalKm || 0, units)));
    lastAcceptedPosRef.current = null;
    index.current = draftRun.routePoints.length;
    segment.current = (draftRun.routePoints.at(-1)?.segment || 0) + 1;
    simStepRef.current = index.current;
    setElapsedSeconds(draftRun.elapsedSeconds);
    setDistanceMeters(draftRun.distanceKm * 1000);
    setRoutePoints(draftRun.routePoints || []);
    setIsSimulating(draftRun.isSimulating);
    setIsRunning(true);
    setIsPaused(false);
    setDraftRun(null);
  };

  const stopAndSaveRun = async () => {
    setSaving(true);
    try {
      const measured = filterAndMeasureRoute(routePoints);
      const finalMeters = measured.distanceMeters > 0 ? measured.distanceMeters : distanceMeters;
      if (finalMeters < 1) throw new Error("Record some distance before saving.");
      const finalKm = finalMeters / 1000;
      const paceSec = paceSecPerKm(finalMeters, elapsedSeconds);
      const paceText = formatPaceFromSec(paceSec, units);
      const weight = user?.profile?.weight || 74;
      const calories = Math.round(finalKm * weight * 1.036);

      const res = await runService.saveRun({
        durationSeconds: Math.max(1, elapsedSeconds),
        distanceKm: finalKm,
        avgPace: paceText,
        caloriesBurned: calories,
        notes: `${runType.toUpperCase()} run${isSimulating ? " (simulated)" : ""}`,
        routePoints: options.privateRoute ? [] : measured.acceptedPoints,
        shoe: options.shoe,
        routeName: options.routeName,
        simulated: isSimulating,
        bests: options.privateRoute || isSimulating ? {} : bestSegments(measured.acceptedPoints),
      });

      await clearActiveRunDraft();
      setIsRunning(false);
      setIsPaused(false);
      setIsSimulating(false);
      setPostRunSummary(res.data);
      await loadRunsAndDraft();
      showToast(res.message, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to save run.", "error");
    } finally {
      setSaving(false);
    }
  };

  const currentDistanceKm = distanceMeters / 1000;
  const currentPaceSec = paceSecPerKm(distanceMeters, elapsedSeconds);
  const currentPaceDisplay = formatPaceFromSec(currentPaceSec, units);

  // Weekly distance progress
  const [weekAnchor] = useState(Date.now);
  const weeklyDistKm = useMemo(() => {
    const weekAgo = weekAnchor - 7 * 86400000;
    return savedRuns
      .filter((r) => !r.simulated && new Date(r.startedAt).getTime() >= weekAgo)
      .reduce((s, r) => s + r.distanceKm, 0);
  }, [savedRuns, weekAnchor]);

  const filteredRuns = useMemo(() => {
    const list = savedRuns.filter((r) => {
      if (typeFilter === "all") return true;
      return (r.notes || "").toLowerCase().includes(typeFilter);
    });
    if (sortBy === "distance") return [...list].sort((a, b) => b.distanceKm - a.distanceKm);
    if (sortBy === "pace") {
      return [...list].sort((a, b) => {
        const pa = a.distanceKm > 0 ? a.durationSeconds / a.distanceKm : 9999;
        const pb = b.distanceKm > 0 ? b.durationSeconds / b.distanceKm : 9999;
        return pa - pb;
      });
    }
    return [...list].sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }, [savedRuns, typeFilter, sortBy]);

  const renderSplitsAndPaceChart = (run: Run) => {
    const splits = computeRunSplits(run.routePoints || [], run.durationSeconds, run.distanceKm, units);
    const chartData = splits.map((s) => ({
      split: `${s.splitNumber}`,
      paceMin: Number((s.paceSecPerKm / 60).toFixed(2)),
    }));

    return (
      <div className="space-y-5">
        <RunRecap run={run} runs={savedRuns} />
        {!!run.routePoints?.length && (
          <RouteMap
            center={{
              lat: run.routePoints?.[0]?.latitude || 28.6129,
              lng: run.routePoints?.[0]?.longitude || 77.2295,
            }}
            points={run.routePoints || []}
            heightClass="h-56"
            interactive={false}
            fitBoundsToRoute
          />
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)]">
            <div className="text-xs text-[var(--text-secondary)]">Distance</div>
            <div className="text-2xl font-bold font-metric tabular text-[var(--run-text)] mt-0.5">
              {convertDistance(run.distanceKm, units).toFixed(2)} {distUnit}
            </div>
          </div>
          <div className="p-3 rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)]">
            <div className="text-xs text-[var(--text-secondary)]">Duration</div>
            <div className="text-2xl font-bold font-metric tabular mt-0.5">
              {formatDuration(run.durationSeconds)}
            </div>
          </div>
          <div className="p-3 rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)]">
            <div className="text-xs text-[var(--text-secondary)]">Avg Pace</div>
            <div className="text-2xl font-bold font-metric tabular mt-0.5">
              {formatPaceFromSec(run.durationSeconds / run.distanceKm, units)}
            </div>
          </div>
        </div>

        {chartData.length >= 2 && (
          <React.Suspense fallback={null}>
            <PaceChart chartData={chartData} distUnit={distUnit} />
          </React.Suspense>
        )}

        {splits.length > 0 && (
          <DataTable
            caption="Run splits"
            rowKey={(s) => String(s.splitNumber)}
            data={splits}
            columns={[
              { key: "split", header: "Split", render: (s) => `#${s.splitNumber}` },
              { key: "dist", header: "Segment", render: (s) => s.distanceLabel },
              { key: "pace", header: "Pace", render: (s) => s.paceFormatted },
              {
                key: "elapsed",
                header: "Elapsed",
                align: "right",
                render: (s) => formatDuration(s.elapsedSeconds),
              },
            ]}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--run-text)] uppercase tracking-wider">Running</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            {activityTab === "gps"
              ? "Run Tracker & Splits"
              : activityTab === "field"
                ? "Athletic performance"
                : "Yo-Yo IR1 Endurance Test"}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {activityTab === "gps"
              ? "GPS route recording with accuracy filtering, Haversine distance, and kilometre splits."
              : "Measure individual or team performance with timed audio cues."}
          </p>
        </div>

        <Tabs
          activeId={activityTab}
          onChange={(tab) => {
            if (!isRunning) setActivityTab(tab);
          }}
          items={[
            { id: "gps", label: "GPS Run" },
            { id: "yoyo", label: "Yo-Yo IR1" },
            { id: "field", label: "Field tests" },
          ]}
        />
      </div>

      {activityTab === "field" ? (
        <FieldTests />
      ) : activityTab === "yoyo" ? (
        <YoYoTest />
      ) : (
        <div className="space-y-6">
          {/* Wake Lock + Honest Browser GPS Notice */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-2">
              <ShieldAlert size={15} strokeWidth={1.5} className="text-[var(--run-text)] shrink-0" />
              <span>{wakeLockNotice}</span>
            </span>
            <span className="text-[var(--text-tertiary)]">Keep this tab open while recording.</span>
          </div>

          {/* Crash-safe Draft Resume Banner */}
          {!isRunning && draftRun && (
            <div className="bg-[var(--bg-surface)] border border-[var(--run)]/40 rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <RotateCcw size={18} strokeWidth={1.5} className="text-[var(--run-text)] shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Interrupted run autosaved</p>
                  <p className="text-xs text-[var(--text-secondary)] tabular">
                    {convertDistance(draftRun.distanceKm, units).toFixed(2)} {distUnit} ·{" "}
                    {formatDuration(draftRun.elapsedSeconds)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    await clearActiveRunDraft();
                    setDraftRun(null);
                  }}
                >
                  Discard
                </Button>
                <Button variant="primary" size="sm" onClick={resumeDraftRun}>
                  Resume run
                </Button>
              </div>
            </div>
          )}

          {/* LIVE / PRE-RUN PANEL */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 sm:p-6 space-y-5">
              {/* GPS Signal Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      gpsSignal === "ready"
                        ? "success"
                        : gpsSignal === "weak"
                          ? "warning"
                          : gpsSignal === "denied"
                            ? "error"
                            : "default"
                    }
                  >
                    {isSimulating
                      ? "Simulation"
                      : gpsSignal === "ready"
                        ? `GPS Ready (±${Math.round(gpsAccuracy || 5)}m)`
                        : gpsSignal === "weak"
                          ? "GPS Weak Signal"
                          : gpsSignal === "denied"
                            ? "GPS Permission Denied"
                            : "GPS Idle — Tap Locate"}
                  </Badge>
                  {isAutoPaused && <Badge variant="warning">Auto-Paused</Badge>}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={locateUser}
                    leftIcon={<Navigation size={14} strokeWidth={1.5} />}
                  >
                    Locate Me
                  </Button>
                  <Toggle checked={showLiveMap} onChange={setShowLiveMap} label="Map" />
                </div>
              </div>

              {/* Large Readout */}
              <div className="grid grid-cols-3 gap-3 bg-[var(--bg-base)] border border-[var(--border-default)] rounded-[12px] p-4 sm:p-6 text-center">
                <div>
                  <div className="text-xs font-medium text-[var(--text-secondary)]">Distance</div>
                  <div className="text-4xl sm:text-5xl font-bold font-metric tabular text-[var(--run-text)] mt-1">
                    {convertDistance(currentDistanceKm, units).toFixed(2)}
                  </div>
                  <div className="text-xs text-[var(--text-tertiary)]">{distUnit}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-[var(--text-secondary)]">Time</div>
                  <div className="text-4xl sm:text-5xl font-bold font-metric tabular mt-1">
                    {formatDuration(elapsedSeconds)}
                  </div>
                  <div className="text-xs text-[var(--text-tertiary)]">mm:ss</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-[var(--text-secondary)]">Current Pace</div>
                  <div className="text-4xl sm:text-5xl font-bold font-metric tabular mt-1">
                    {currentPaceDisplay.split(" ")[0]}
                  </div>
                  <div className="text-xs text-[var(--text-tertiary)]">/{distUnit}</div>
                </div>
              </div>

              <span className="sr-only">Run controls</span>
              {isRunning && (
                <RunLive
                  options={options}
                  intervals={runType === "intervals"}
                  elapsed={elapsedSeconds}
                  points={routePoints}
                  meters={distanceMeters}
                  goal={Number(goalDistInput) * 1000 * (units === "imperial" ? 1.609344 : 1)}
                  paused={isAutoPaused || isPaused}
                />
              )}
              {!isRunning ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Run Type
                      </span>
                      <SegmentedControl
                        ariaLabel="Run type"
                        value={runType}
                        onChange={setRunType}
                        options={[
                          { value: "easy", label: "Easy" },
                          { value: "tempo", label: "Tempo" },
                          { value: "intervals", label: "Intervals" },
                          { value: "long", label: "Long" },
                        ]}
                      />
                    </div>
                    <Input
                      label={`Optional Goal (${distUnit})`}
                      type="number"
                      step="0.5"
                      min="0"
                      value={goalDistInput}
                      onChange={(e) => setGoalDistInput(e.target.value)}
                    />
                  </div>

                  <RunSettings
                    options={options}
                    setOptions={setOptions}
                    runs={savedRuns}
                    intervals={runType === "intervals"}
                  />
                  <Toggle
                    checked={autoPause}
                    onChange={setAutoPause}
                    label="Auto-pause when stationary"
                    description="Pauses timer automatically when speed drops below 1.5 km/h"
                  />

                  <div className="flex flex-wrap gap-3 pt-1">
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => startRun(false)}
                      leftIcon={<Play size={16} strokeWidth={1.5} />}
                    >
                      Start GPS Run
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={() => startRun(true)}
                      leftIcon={<MapPin size={16} strokeWidth={1.5} />}
                    >
                      Simulate Test Run
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => {
                      lastAcceptedPosRef.current = null;
                      autoStopped.current = false;
                      segment.current++;
                      setIsPaused((p) => !p);
                      setIsAutoPaused(false);
                    }}
                    leftIcon={
                      isPaused ? <Play size={16} strokeWidth={1.5} /> : <Pause size={16} strokeWidth={1.5} />
                    }
                  >
                    {isPaused ? "Resume" : "Pause"}
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    loading={saving}
                    onClick={stopAndSaveRun}
                    leftIcon={<Square size={15} strokeWidth={1.5} />}
                  >
                    Finish & Save Run
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={saving}
                    onClick={async () => {
                      if (!confirm("Discard this run?")) return;
                      setIsRunning(false);
                      setIsSimulating(false);
                      setIsAutoPaused(false);
                      setElapsedSeconds(0);
                      setDistanceMeters(0);
                      setRoutePoints([]);
                      setDraftRun(null);
                      await clearActiveRunDraft();
                    }}
                  >
                    Discard run
                  </Button>
                </div>
              )}

              {showLiveMap &&
                !options.privateRoute &&
                (isRunning || gpsSignal === "ready" ? (
                  <RouteMap center={coords} points={routePoints} heightClass="h-64 sm:h-80" />
                ) : (
                  <div className="ft-panel text-sm">Start a run or locate yourself to load the map.</div>
                ))}
            </section>

            {/* Right Sidebar Card: Weekly Distance Ring */}
            <aside className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 flex flex-col items-center justify-center gap-4">
              <ProgressRing
                value={convertDistance(weeklyDistKm, units)}
                max={convertDistance(goals.weeklyRunKmTarget, units)}
                label={`Weekly ${distUnit} goal`}
                sublabel={`${convertDistance(weeklyDistKm, units).toFixed(1)} / ${convertDistance(goals.weeklyRunKmTarget, units).toFixed(0)} ${distUnit}`}
                color="var(--run)"
                size={140}
                strokeWidth={10}
              />
              <p className="text-xs text-[var(--text-secondary)] text-center">
                {savedRuns.length} total runs logged
              </p>
            </aside>
          </div>

          {/* RUN HISTORY */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Run History</h2>
              <div className="flex flex-wrap items-center gap-3">
                <Select
                  aria-label="Filter runs by type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  options={[
                    { value: "all", label: "All run types" },
                    { value: "easy", label: "Easy" },
                    { value: "tempo", label: "Tempo" },
                    { value: "intervals", label: "Intervals" },
                    { value: "long", label: "Long" },
                  ]}
                />
                <Select
                  aria-label="Sort runs"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "recent" | "distance" | "pace")}
                  options={[
                    { value: "recent", label: "Newest first" },
                    { value: "distance", label: "Longest distance" },
                    { value: "pace", label: "Fastest pace" },
                  ]}
                />
              </div>
            </div>

            {runsError && <ErrorState message={runsError} onRetry={loadRunsAndDraft} />}

            {loadingRuns ? (
              <SkeletonCard className="h-40" />
            ) : filteredRuns.length === 0 ? (
              <EmptyState
                icon={<Footprints size={18} strokeWidth={1.5} />}
                title="No runs recorded yet"
                description="Start a GPS run or simulated test loop above to see splits and pace trends."
                actionLabel="Simulate Test Run"
                onAction={() => startRun(true)}
              />
            ) : (
              <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] overflow-hidden">
                {filteredRuns.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center justify-between gap-3 py-3.5 px-4 border-b border-[var(--border-default)] last:border-b-0 hover:bg-[var(--bg-raised)]/50"
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          setSelectedRunDetail(await runService.getRunById(run.id));
                        } catch {
                          showToast("Could not open run.", "error");
                        }
                      }}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold tabular text-[var(--run-text)]">
                          {convertDistance(run.distanceKm, units).toFixed(2)} {distUnit}
                        </span>
                        <span className="text-xs text-[var(--text-tertiary)]">·</span>
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {new Date(run.startedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                        {formatDuration(run.durationSeconds)} ·{" "}
                        {formatPaceFromSec(run.durationSeconds / run.distanceKm, units)} ·{" "}
                        {run.pending ? "Sync pending" : run.routeName || run.notes || "Outdoor run"}
                      </p>
                    </button>
                    <button
                      type="button"
                      disabled={run.pending}
                      aria-label="Delete run"
                      onClick={async () => {
                        if (!confirm("Delete this run permanently?")) return;
                        try {
                          await runService.deleteRun(run.id);
                        } catch {
                          showToast("Unable to delete run.", "error");
                          return;
                        }
                        await loadRunsAndDraft();
                        showToast("Run deleted.", "info");
                      }}
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer shrink-0"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Post-Run Summary Sheet */}
      <Sheet
        isOpen={Boolean(postRunSummary)}
        onClose={() => setPostRunSummary(null)}
        title="Run Summary"
        subtitle="Route, pace curve, and splits"
        maxWidth="max-w-2xl"
      >
        {postRunSummary && renderSplitsAndPaceChart(postRunSummary)}
      </Sheet>

      {/* Run Detail Sheet */}
      <Sheet
        isOpen={Boolean(selectedRunDetail)}
        onClose={() => setSelectedRunDetail(null)}
        title="Run Details"
        subtitle={
          selectedRunDetail
            ? new Date(selectedRunDetail.startedAt).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : ""
        }
        maxWidth="max-w-2xl"
      >
        {selectedRunDetail && renderSplitsAndPaceChart(selectedRunDetail)}
      </Sheet>
    </div>
  );
};
