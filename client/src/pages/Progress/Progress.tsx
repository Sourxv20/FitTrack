import { Monthly, MuscleMap, Photos } from "./Reports";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Download, Dumbbell, Footprints, Scale, Award } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
} from "recharts";
import { workoutService, runService, profileService } from "../../services/workoutService";
import { WorkoutSession, Run } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
import { useToast } from "../../context/ToastContext";
import { DEMO_BODY_MEASUREMENTS } from "../../data/demoSeed";
import { BodyMeasurementEntry, loadBodyMeasurements, saveBodyMeasurement } from "../../services/localStore";
import {
  calculateVolume,
  computeBestRunDistances,
  convertDistance,
  convertWeight,
  epley1RM,
  toKg,
} from "../../utils/metrics";
import { formatDuration } from "../../utils/formatters";
import {
  Button,
  Input,
  Select,
  SegmentedControl,
  Tabs,
  StatTile,
  ChartWrapper,
  chartAxisProps,
  chartGridProps,
  chartTooltipStyle,
  DataTable,
  SkeletonCard,
  EmptyState,
  ErrorState,
  Badge,
} from "../../components/ui";

type RangeKey = "7d" | "30d" | "90d" | "1y" | "all";

export const Progress: React.FC = () => {
  const { isDemo } = useAuth();
  const { units, weightUnit, distUnit, goals } = useUnits();
  const { showToast } = useToast();

  const [range, setRange] = useState<RangeKey>("30d");
  const [tab, setTab] = useState<"strength" | "running" | "body" | "report">("strength");

  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurementEntry[]>([]);
  const [pickedId, setSelectedExerciseId] = useState<string>("");

  const [weightInput, setWeightInput] = useState("");
  const [bodyFatInput, setBodyFatInput] = useState("");
  const [waistInput, setWaistInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [w, r] = await Promise.all([workoutService.getHistory(), runService.getRuns()]);
      const m = loadBodyMeasurements(isDemo, DEMO_BODY_MEASUREMENTS);
      setWorkouts(Array.isArray(w) ? w : []);
      setRuns(r.filter((x) => !x.simulated && !x.notes?.includes("(simulated)")));
      setMeasurements(m);
    } catch (err: any) {
      setError(err?.message || "Failed to load progress data.");
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const [now] = useState(Date.now);
  const cutoffMs = useMemo(() => {
    if (range === "7d") return now - 7 * 86400000;
    if (range === "30d") return now - 30 * 86400000;
    if (range === "90d") return now - 90 * 86400000;
    if (range === "1y") return now - 365 * 86400000;
    return 0;
  }, [range, now]);

  const rangedWorkouts = useMemo(
    () => workouts.filter((w) => new Date(w.startedAt).getTime() >= cutoffMs),
    [workouts, cutoffMs]
  );

  const rangedRuns = useMemo(
    () => runs.filter((r) => new Date(r.startedAt).getTime() >= cutoffMs),
    [runs, cutoffMs]
  );

  const rangedMeasurements = useMemo(
    () => measurements.filter((m) => new Date(m.date).getTime() >= cutoffMs),
    [measurements, cutoffMs]
  );

  // Exercises present in workouts
  const loggedExercises = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of workouts) {
      for (const s of w.sets || []) {
        map.set(s.exerciseId, s.exercise?.name || s.exerciseId);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ value: id, label: name }));
  }, [workouts]);

  const selectedExerciseId =
    pickedId || loggedExercises.find((e) => e.value === "bench-press")?.value || loggedExercises[0]?.value || "";

  // Estimated 1RM trend for selected exercise
  const e1rmSeries = useMemo(() => {
    if (!selectedExerciseId) return [];
    const byDate = new Map<string, number>();
    for (const w of rangedWorkouts) {
      const matching = (w.sets || []).filter((s) => s.exerciseId === selectedExerciseId && s.completed !== false);
      if (matching.length === 0) continue;
      const peak = Math.max(...matching.map((s) => epley1RM(s.weightKg, s.reps)));
      const d = w.startedAt.slice(0, 10);
      if (!byDate.has(d) || peak > byDate.get(d)!) byDate.set(d, peak);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, kg]) => ({ date: date.slice(5), e1rm: convertWeight(kg, units) }));
  }, [rangedWorkouts, selectedExerciseId, units]);

  // Volume by muscle group
  const muscleVolumeData = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of rangedWorkouts) {
      for (const s of w.sets || []) {
        if (s.completed === false) continue;
        const cat = s.exercise?.category || "Other";
        const vol = s.weightKg * s.reps;
        map.set(cat, (map.get(cat) || 0) + vol);
      }
    }
    return Array.from(map.entries()).map(([muscle, kg]) => ({
      muscle,
      volume: Math.round(convertWeight(kg, units)),
    }));
  }, [rangedWorkouts, units]);

  // PR Timeline
  const prTimeline = useMemo(() => {
    const chrono = [...workouts].sort(
      (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
    );
    const bestSoFar = new Map<string, number>();
    const events: Array<{ id: string; date: string; exercise: string; set: string; e1rm: number }> = [];

    for (const w of chrono) {
      for (const s of w.sets || []) {
        if (s.completed === false || s.weightKg <= 0 || s.reps <= 0) continue;
        const est = epley1RM(s.weightKg, s.reps);
        const prev = bestSoFar.get(s.exerciseId) || 0;
        if (est > prev) {
          bestSoFar.set(s.exerciseId, est);
          if (new Date(w.startedAt).getTime() >= cutoffMs) {
            events.push({
              id: `${w.id}-${s.exerciseId}-${s.setNumber}`,
              date: w.startedAt.slice(0, 10),
              exercise: s.exercise?.name || s.exerciseId,
              set: `${convertWeight(s.weightKg, units)} ${weightUnit} × ${s.reps}`,
              e1rm: convertWeight(est, units),
            });
          }
        }
      }
    }
    return events.reverse();
  }, [workouts, cutoffMs, units, weightUnit]);

  // Running distance & pace charts
  const runCharts = useMemo(() => {
    const chrono = [...rangedRuns].sort(
      (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
    );
    const paceSeries = chrono.map((r) => {
      const secPerKm = r.distanceKm > 0 ? r.durationSeconds / r.distanceKm : 0;
      const minPerUnit = units === "imperial" ? (secPerKm * 1.60934) / 60 : secPerKm / 60;
      return {
        date: r.startedAt.slice(5, 10),
        distance: convertDistance(r.distanceKm, units),
        paceMin: Number(minPerUnit.toFixed(2)),
      };
    });

    const weekMap = new Map<string, number>();
    for (const r of chrono) {
      const dt = new Date(r.startedAt);
      const day = dt.getDay();
      const mon = new Date(dt);
      mon.setDate(dt.getDate() + (day === 0 ? -6 : 1 - day));
      const key = mon.toISOString().slice(5, 10);
      weekMap.set(key, (weekMap.get(key) || 0) + convertDistance(r.distanceKm, units));
    }
    const weeklyDistance = Array.from(weekMap.entries()).map(([week, distance]) => ({
      week,
      distance: Number(distance.toFixed(2)),
    }));

    return { paceSeries, weeklyDistance, bests: computeBestRunDistances(rangedRuns) };
  }, [rangedRuns, units]);

  // Plain-language rule-based insights (never labeled as AI)
  const ruleInsights = useMemo(() => {
    const notes: string[] = [];
    if (e1rmSeries.length >= 2) {
      const first = e1rmSeries[0].e1rm;
      const last = e1rmSeries[e1rmSeries.length - 1].e1rm;
      const diff = Math.round((last - first) * 10) / 10;
      const exName = loggedExercises.find((e) => e.value === selectedExerciseId)?.label || "Selected lift";
      if (diff > 0) notes.push(`${exName} estimated 1RM is up ${diff} ${weightUnit} over this range.`);
      else if (diff < 0)
        notes.push(`${exName} estimated 1RM is down ${Math.abs(diff)} ${weightUnit} over this range.`);
    }
    if (rangedRuns.length > 0) {
      const totalKm = rangedRuns.reduce((s, r) => s + r.distanceKm, 0);
      notes.push(
        `Logged ${convertDistance(totalKm, units).toFixed(1)} ${distUnit} across ${rangedRuns.length} run${
          rangedRuns.length === 1 ? "" : "s"
        }.`
      );
    }
    if (rangedWorkouts.length > 0) {
      const totalVolKg = rangedWorkouts.reduce((s, w) => s + calculateVolume(w.sets || []), 0);
      notes.push(
        `Total gym tonnage is ${Math.round(convertWeight(totalVolKg, units)).toLocaleString()} ${weightUnit} across ${rangedWorkouts.length} sessions.`
      );
    }
    if (rangedMeasurements.length >= 2) {
      const wDiff =
        convertWeight(rangedMeasurements[rangedMeasurements.length - 1].weightKg, units) -
        convertWeight(rangedMeasurements[0].weightKg, units);
      const rounded = Math.round(wDiff * 10) / 10;
      if (rounded !== 0) {
        notes.push(`Body weight changed by ${rounded > 0 ? "+" : ""}${rounded} ${weightUnit} in this window.`);
      }
    }
    return notes;
  }, [
    e1rmSeries,
    loggedExercises,
    selectedExerciseId,
    rangedRuns,
    rangedWorkouts,
    rangedMeasurements,
    units,
    weightUnit,
    distUnit,
  ]);

  const handleAddMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const wVal = parseFloat(weightInput);
    if (!Number.isFinite(wVal) || wVal <= 0) {
      showToast("Enter a valid weight.", "error");
      return;
    }
    const entry: BodyMeasurementEntry = {
      id: "bm_" + Date.now(),
      date: new Date().toISOString().slice(0, 10),
      weightKg: toKg(wVal, units),
      bodyFatPct: bodyFatInput ? parseFloat(bodyFatInput) : undefined,
      waistCm: waistInput ? parseFloat(waistInput) : undefined,
    };
    const next = saveBodyMeasurement(isDemo, entry, DEMO_BODY_MEASUREMENTS);
    setMeasurements(next);
    setWeightInput("");
    setBodyFatInput("");
    setWaistInput("");
    showToast("Measurement logged.", "success");
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonCard className="h-72" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--accent-text)] uppercase tracking-wider">Analytics</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">Progress</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Strength 1RM trends, running pace splits, and body measurements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel="Time range"
            value={range}
            onChange={setRange}
            options={[
              { value: "7d", label: "7d" },
              { value: "30d", label: "30d" },
              { value: "90d", label: "90d" },
              { value: "1y", label: "1y" },
              { value: "all", label: "All" },
            ]}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              try {
                await profileService.exportData("csv");
              } catch {
                showToast("Export unavailable. Check your connection.", "error");
                return;
              }
              showToast("Exported workouts and runs as CSV.", "success");
            }}
            leftIcon={<Download size={14} strokeWidth={1.5} />}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadAll} />}

      {/* Computed Plain-Language Insights */}
      {ruleInsights.length > 0 && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Period Observations
          </h2>
          <ul className="space-y-1 text-sm text-[var(--text-primary)]">
            {ruleInsights.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          { id: "strength", label: "Strength" },
          { id: "running", label: "Running" },
          { id: "body", label: "Body" },
          { id: "report", label: "Monthly report" },
        ]}
      />

      {tab === "report" && <Monthly workouts={workouts} runs={runs} />}
      {tab === "body" && <Photos />}
      {tab === "strength" && <MuscleMap workouts={rangedWorkouts} />}
      {tab === "strength" && (
        <div className="space-y-6">
          {rangedWorkouts.length === 0 ? (
            <EmptyState
              icon={<Dumbbell size={18} strokeWidth={1.5} />}
              title="No strength sessions in this range"
              description="Expand your time range or complete a gym workout to view 1RM and volume trends."
              actionHref="/gym"
              actionLabel="Go to Gym"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartWrapper
                  title="Estimated 1RM Over Time"
                  subtitle={`Epley formula in ${weightUnit}`}
                  rightSlot={
                    loggedExercises.length > 0 && (
                      <div className="w-48">
                        <Select
                          aria-label="Select exercise for e1RM chart"
                          value={selectedExerciseId}
                          onChange={(e) => setSelectedExerciseId(e.target.value)}
                          options={loggedExercises}
                        />
                      </div>
                    )
                  }
                >
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={e1rmSeries}>
                        <CartesianGrid {...chartGridProps} />
                        <XAxis dataKey="date" {...chartAxisProps} />
                        <YAxis {...chartAxisProps} />
                        <RechartsTooltip contentStyle={chartTooltipStyle} />
                        <Line
                          type="monotone"
                          dataKey="e1rm"
                          name={`e1RM (${weightUnit})`}
                          stroke="var(--gym)"
                          strokeWidth={2}
                          dot={{ r: 4, fill: "var(--gym)" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartWrapper>

                <ChartWrapper title="Volume by Muscle Group" subtitle={`Total lifted (${weightUnit})`}>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={muscleVolumeData}>
                        <CartesianGrid {...chartGridProps} />
                        <XAxis dataKey="muscle" {...chartAxisProps} />
                        <YAxis {...chartAxisProps} />
                        <RechartsTooltip contentStyle={chartTooltipStyle} />
                        <Bar
                          dataKey="volume"
                          name={`Volume (${weightUnit})`}
                          fill="var(--gym)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartWrapper>
              </div>

              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Award size={16} strokeWidth={1.5} className="text-[var(--accent-text)]" />
                  <h2 className="text-base font-semibold">Personal Records Timeline</h2>
                </div>
                {prTimeline.length === 0 ? (
                  <p className="text-sm text-[var(--text-secondary)]">No PR milestones recorded in this range.</p>
                ) : (
                  <DataTable
                    caption="Personal records timeline"
                    rowKey={(r) => r.id}
                    data={prTimeline.slice(0, 15)}
                    columns={[
                      { key: "date", header: "Date", render: (r) => r.date },
                      { key: "ex", header: "Exercise", render: (r) => r.exercise },
                      { key: "set", header: "Set", render: (r) => r.set },
                      {
                        key: "e1rm",
                        header: `Est. 1RM (${weightUnit})`,
                        align: "right",
                        render: (r) => (
                          <Badge variant="accent">
                            {r.e1rm} {weightUnit}
                          </Badge>
                        ),
                      },
                    ]}
                  />
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* RUNNING TAB */}
      {tab === "running" && (
        <div className="space-y-6">
          {rangedRuns.length === 0 ? (
            <EmptyState
              icon={<Footprints size={18} strokeWidth={1.5} />}
              title="No runs in this range"
              description="Record a run or try the simulated GPS loop to inspect distance and pace trends."
              actionHref="/running"
              actionLabel="Go to Running"
            />
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatTile
                  label="Fastest 1 km"
                  value={runCharts.bests.fastest1kSec ? formatDuration(runCharts.bests.fastest1kSec) : "—"}
                  domain="run"
                />
                <StatTile
                  label="Fastest 3 km"
                  value={runCharts.bests.fastest3kSec ? formatDuration(runCharts.bests.fastest3kSec) : "—"}
                  domain="run"
                />
                <StatTile
                  label="Half marathon"
                  value={runCharts.bests.halfSec ? formatDuration(runCharts.bests.halfSec) : "—"}
                  domain="run"
                />
                <StatTile
                  label="Fastest 5 km"
                  value={runCharts.bests.fastest5kSec ? formatDuration(runCharts.bests.fastest5kSec) : "—"}
                  domain="run"
                />
                <StatTile
                  label="Fastest 10 km"
                  value={runCharts.bests.fastest10kSec ? formatDuration(runCharts.bests.fastest10kSec) : "—"}
                  domain="run"
                />
                <StatTile
                  label="Longest Run"
                  value={convertDistance(runCharts.bests.longestKm, units).toFixed(2)}
                  unit={distUnit}
                  domain="run"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartWrapper title="Weekly Distance" subtitle={`Distance in ${distUnit}`}>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={runCharts.weeklyDistance}>
                        <CartesianGrid {...chartGridProps} />
                        <XAxis dataKey="week" {...chartAxisProps} />
                        <YAxis {...chartAxisProps} />
                        <RechartsTooltip contentStyle={chartTooltipStyle} />
                        <Bar
                          dataKey="distance"
                          name={`Distance (${distUnit})`}
                          fill="var(--run)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartWrapper>

                <ChartWrapper title="Pace Trend" subtitle={`Minutes per ${distUnit} (lower is faster)`}>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={runCharts.paceSeries}>
                        <CartesianGrid {...chartGridProps} />
                        <XAxis dataKey="date" {...chartAxisProps} />
                        <YAxis {...chartAxisProps} reversed />
                        <RechartsTooltip contentStyle={chartTooltipStyle} />
                        <Line
                          type="monotone"
                          dataKey="paceMin"
                          name={`Pace (min/${distUnit})`}
                          stroke="var(--run)"
                          strokeWidth={2}
                          dot={{ r: 4, fill: "var(--run)" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartWrapper>
              </div>
            </>
          )}
        </div>
      )}

      {/* BODY TAB */}
      {tab === "body" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ChartWrapper
              title="Body Weight Trend"
              subtitle={`Goal line: ${convertWeight(goals.targetWeightKg, units)} ${weightUnit}`}
              className="lg:col-span-2"
            >
              {rangedMeasurements.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
                  Log your body weight on the right to start plotting your trend against your goal.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={rangedMeasurements.map((m) => ({
                        date: m.date.slice(5),
                        weight: convertWeight(m.weightKg, units),
                      }))}
                    >
                      <CartesianGrid {...chartGridProps} />
                      <XAxis dataKey="date" {...chartAxisProps} />
                      <YAxis {...chartAxisProps} domain={["auto", "auto"]} />
                      <RechartsTooltip contentStyle={chartTooltipStyle} />
                      <ReferenceLine
                        y={convertWeight(goals.targetWeightKg, units)}
                        stroke="var(--accent)"
                        strokeDasharray="4 4"
                      />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        name={`Weight (${weightUnit})`}
                        stroke="var(--text-primary)"
                        strokeWidth={2}
                        dot={{ r: 4, fill: "var(--accent)" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartWrapper>

            <form
              onSubmit={handleAddMeasurement}
              className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Scale size={16} strokeWidth={1.5} className="text-[var(--accent-text)]" />
                <h2 className="text-base font-semibold">Log Measurements</h2>
              </div>
              <Input
                label={`Weight (${weightUnit})`}
                type="number"
                step="0.1"
                placeholder={units === "imperial" ? "163.5" : "74.2"}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                required
              />
              <Input
                label="Body Fat % (optional)"
                type="number"
                step="0.1"
                placeholder="15.0"
                value={bodyFatInput}
                onChange={(e) => setBodyFatInput(e.target.value)}
              />
              <Input
                label="Waist cm (optional)"
                type="number"
                step="0.5"
                placeholder="82.0"
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
              />
              <Button type="submit" variant="primary" fullWidth>
                Save Entry
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
