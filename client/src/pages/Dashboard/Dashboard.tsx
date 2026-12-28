import { TrainingPlan, localDay } from "./TrainingPlan";
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Dumbbell, Footprints, Award, ArrowRight } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import { workoutService, runService } from "../../services/workoutService";
import { WorkoutSession, Run, RoutePoint } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
import {
  calculateVolume,
  computeTopSetSummary,
  convertDistance,
  convertWeight,
  epley1RM,
  computeBestRunDistances,
  formatPaceFromSec,
} from "../../utils/metrics";
import {
  Button,
  StatTile,
  ChartWrapper,
  chartAxisProps,
  chartGridProps,
  chartTooltipStyle,
  ProgressRing,
  CalendarHeatmap,
  ListRow,
  Badge,
  SkeletonCard,
  EmptyState,
  ErrorState,
} from "../../components/ui";

const MiniRouteSvg: React.FC<{ points?: RoutePoint[] }> = ({ points }) => {
  if (!points || points.length < 2) {
    return (
      <div className="w-10 h-10 rounded-[8px] bg-[var(--run-muted)] text-[var(--run-text)] flex items-center justify-center shrink-0">
        <Footprints size={16} strokeWidth={1.5} />
      </div>
    );
  }
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = maxLat - minLat || 0.001;
  const lngSpan = maxLng - minLng || 0.001;

  const d = points
    .map((p, idx) => {
      const x = 4 + ((p.longitude - minLng) / lngSpan) * 32;
      const y = 36 - ((p.latitude - minLat) / latSpan) * 32;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="w-10 h-10 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
        <path
          d={d}
          fill="none"
          stroke="var(--run)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { units, weightUnit, distUnit, goals } = useUnits();
  const navigate = useNavigate();

  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wList, rList] = await Promise.all([workoutService.getHistory(), runService.getRuns()]);
      setWorkouts(Array.isArray(wList) ? wList : []);
      setRuns(rList.filter((r) => !r.simulated && !r.notes?.includes("(simulated)")));
    } catch (err: any) {
      setError(err?.message || "Failed to load dashboard activity.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const [todayStamp] = useState(Date.now);
  const greetingText = useMemo(() => {
    const hour = new Date(todayStamp).getHours();
    const part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    const firstName = user?.name?.split(" ")[0] || "Athlete";
    return `${part}, ${firstName}`;
  }, [user, todayStamp]);

  const dateText = useMemo(
    () =>
      new Date(todayStamp).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    [todayStamp]
  );

  // Weekly boundaries (last 7 days vs prior 7 days)
  const metrics = useMemo(() => {
    const now = todayStamp;
    const weekMs = 7 * 86400000;
    const isThisWeek = (iso: string) => now - new Date(iso).getTime() <= weekMs;
    const isLastWeek = (iso: string) => {
      const diff = now - new Date(iso).getTime();
      return diff > weekMs && diff <= weekMs * 2;
    };

    const curW = workouts.filter((w) => isThisWeek(w.startedAt));
    const prevW = workouts.filter((w) => isLastWeek(w.startedAt));
    const curR = runs.filter((r) => isThisWeek(r.startedAt));
    const prevR = runs.filter((r) => isLastWeek(r.startedAt));

    const curSessions = curW.length;
    const prevSessions = prevW.length;

    const curVolKg = curW.reduce((s, w) => s + calculateVolume(w.sets || []), 0);
    const prevVolKg = prevW.reduce((s, w) => s + calculateVolume(w.sets || []), 0);

    const curDistKm = curR.reduce((s, r) => s + r.distanceKm, 0);
    const prevDistKm = prevR.reduce((s, r) => s + r.distanceKm, 0);

    const curMin = Math.round(
      (curW.reduce((s, w) => s + w.durationSeconds, 0) + curR.reduce((s, r) => s + r.durationSeconds, 0)) / 60
    );
    const prevMin = Math.round(
      (prevW.reduce((s, w) => s + w.durationSeconds, 0) + prevR.reduce((s, r) => s + r.durationSeconds, 0)) / 60
    );

    const diffLabel = (cur: number, prev: number, unitLabel = "") => {
      const delta = Math.round((cur - prev) * 10) / 10;
      const sign = delta > 0 ? "+" : "";
      return `${sign}${delta}${unitLabel ? ` ${unitLabel}` : ""} vs last wk`;
    };

    // Weekly chart (Mon - Sun of current week)
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const today = new Date(todayStamp);
    const diffToMon = (today.getDay() === 0 ? -6 : 1) - today.getDay();
    const mon = new Date(today);
    mon.setDate(today.getDate() + diffToMon);

    const chartData = dayNames.map((day, idx) => {
      const dt = new Date(mon);
      dt.setDate(mon.getDate() + idx);
      const iso = localDay(dt);
      const gymMin = Math.round(
        workouts
          .filter((w) => localDay(new Date(w.startedAt)) === iso)
          .reduce((s, w) => s + w.durationSeconds, 0) / 60
      );
      const runMin = Math.round(
        runs.filter((r) => localDay(new Date(r.startedAt)) === iso).reduce((s, r) => s + r.durationSeconds, 0) /
          60
      );
      return { day, gym: gymMin, run: runMin };
    });

    // Heatmap & streak
    const dateCounts = new Map<string, { gymCount: number; runCount: number }>();
    for (const w of workouts) {
      const d = localDay(new Date(w.startedAt));
      const cur = dateCounts.get(d) || { gymCount: 0, runCount: 0 };
      dateCounts.set(d, { ...cur, gymCount: cur.gymCount + 1 });
    }
    for (const r of runs) {
      const d = localDay(new Date(r.startedAt));
      const cur = dateCounts.get(d) || { gymCount: 0, runCount: 0 };
      dateCounts.set(d, { ...cur, runCount: cur.runCount + 1 });
    }
    const heatmapDays = Array.from(dateCounts.entries()).map(([date, counts]) => ({
      date,
      ...counts,
    }));

    let streak = 0;
    const cursor = new Date(todayStamp);
    if (!dateCounts.has(localDay(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dateCounts.has(localDay(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Personal records
    const liftPrs = new Map<string, { name: string; weightKg: number; reps: number; e1rm: number }>();
    for (const w of workouts) {
      for (const s of w.sets || []) {
        if (s.completed === false) continue;
        const est = epley1RM(s.weightKg, s.reps);
        const name = s.exercise?.name || s.exerciseId;
        const prev = liftPrs.get(s.exerciseId);
        if (!prev || est > prev.e1rm) {
          liftPrs.set(s.exerciseId, { name, weightKg: s.weightKg, reps: s.reps, e1rm: est });
        }
      }
    }
    const topLiftPrs = Array.from(liftPrs.values())
      .sort((a, b) => b.e1rm - a.e1rm)
      .slice(0, 3);
    const runBests = computeBestRunDistances(runs);

    // Combined recent activity
    const recent = [
      ...workouts.map((w) => {
        const muscles = Array.from(
          new Set((w.sets || []).map((s) => s.exercise?.category).filter(Boolean))
        ).slice(0, 3);
        const topSet = computeTopSetSummary(w.sets || []);
        return {
          id: w.id,
          type: "workout" as const,
          date: w.startedAt,
          title: w.title,
          subtitle: `${muscles.length > 0 ? muscles.join(" · ") + " · " : ""}${topSet}`,
          trailingTop: `${convertWeight(calculateVolume(w.sets || []), units).toLocaleString()} ${weightUnit}`,
          trailingBottom: `${Math.round(w.durationSeconds / 60)} min`,
        };
      }),
      ...runs.map((r) => ({
        id: r.id,
        type: "run" as const,
        date: r.startedAt,
        title: `${convertDistance(r.distanceKm, units).toFixed(2)} ${distUnit} Run`,
        subtitle: `${formatPaceFromSec(r.durationSeconds / r.distanceKm, units)} · ${Math.round(r.durationSeconds / 60)} min`,
        trailingTop: `${convertDistance(r.distanceKm, units).toFixed(2)} ${distUnit}`,
        trailingBottom: formatPaceFromSec(r.durationSeconds / r.distanceKm, units),
        routePoints: r.routePoints,
      })),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);

    return {
      curWorkouts: curW.length,
      curSessions,
      prevSessions,
      curVol: convertWeight(curVolKg, units),
      prevVol: convertWeight(prevVolKg, units),
      curDist: convertDistance(curDistKm, units),
      prevDist: convertDistance(prevDistKm, units),
      curMin,
      prevMin,
      diffLabel,
      chartData,
      heatmapDays,
      streak,
      topLiftPrs,
      runBests,
      recent,
    };
  }, [workouts, runs, units, weightUnit, distUnit, todayStamp]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SkeletonCard className="lg:col-span-2 h-72" />
          <SkeletonCard className="h-72" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Equal Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">{dateText}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">{greetingText}</h1>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-3">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate("/gym")}
            leftIcon={<Dumbbell size={16} strokeWidth={1.5} className="text-[var(--gym-text)]" />}
          >
            Start workout
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate("/running")}
            leftIcon={<Footprints size={16} strokeWidth={1.5} className="text-[var(--run-text)]" />}
          >
            Start run
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      <TrainingPlan />
      <section aria-label="Weekly summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Workouts (7d)"
          value={metrics.curWorkouts}
          delta={metrics.diffLabel(metrics.curSessions, metrics.prevSessions, "sessions")}
          deltaPositive={metrics.curSessions >= metrics.prevSessions}
          domain="gym"
          icon={<Dumbbell size={16} strokeWidth={1.5} />}
        />
        <StatTile
          label="Lifted Volume"
          value={Math.round(metrics.curVol).toLocaleString()}
          unit={weightUnit}
          delta={metrics.diffLabel(metrics.curVol, metrics.prevVol, weightUnit)}
          deltaPositive={metrics.curVol >= metrics.prevVol}
          domain="gym"
        />
        <StatTile
          label="Run Distance"
          value={metrics.curDist.toFixed(1)}
          unit={distUnit}
          delta={metrics.diffLabel(metrics.curDist, metrics.prevDist, distUnit)}
          deltaPositive={metrics.curDist >= metrics.prevDist}
          domain="run"
          icon={<Footprints size={16} strokeWidth={1.5} />}
        />
        <StatTile
          label="Active Minutes"
          value={metrics.curMin}
          unit="min"
          delta={metrics.diffLabel(metrics.curMin, metrics.prevMin, "min")}
          deltaPositive={metrics.curMin >= metrics.prevMin}
        />
      </section>

      {/* Activity Chart & Weekly Goal Rings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ChartWrapper
          title="Weekly Activity"
          subtitle="Training minutes across gym and running"
          className="lg:col-span-2"
          rightSlot={
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[8px] bg-[var(--gym)]" />
                Gym
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[8px] bg-[var(--run)]" />
                Running
              </span>
            </div>
          }
        >
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.chartData}>
                <CartesianGrid {...chartGridProps} />
                <XAxis dataKey="day" {...chartAxisProps} />
                <YAxis {...chartAxisProps} />
                <RechartsTooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="gym" name="Gym (min)" fill="var(--gym)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="run" name="Run (min)" fill="var(--run)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartWrapper>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">Weekly Targets</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">Edit targets anytime in Settings</p>
          </div>
          <div className="flex items-center justify-around py-2">
            <ProgressRing
              value={metrics.curWorkouts}
              max={goals.weeklyWorkoutsTarget}
              label="Gym sessions"
              sublabel={`${metrics.curWorkouts}/${goals.weeklyWorkoutsTarget}`}
              color="var(--gym)"
            />
            <ProgressRing
              value={metrics.curDist}
              max={convertDistance(goals.weeklyRunKmTarget, units)}
              label={`Run (${distUnit})`}
              sublabel={`${metrics.curDist.toFixed(1)}/${convertDistance(goals.weeklyRunKmTarget, units).toFixed(0)}`}
              color="var(--run)"
            />
          </div>
        </section>
      </div>

      {/* Consistency Heatmap & Personal Records */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CalendarHeatmap days={metrics.heatmapDays} weeks={12} streak={metrics.streak} />
        </div>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award size={18} strokeWidth={1.5} className="text-[var(--accent-text)]" />
              <h2 className="text-base font-semibold">Personal Records</h2>
            </div>
            <Link to="/progress" className="text-xs font-medium text-[var(--accent-text)] hover:underline">
              View all
            </Link>
          </div>

          {metrics.topLiftPrs.length === 0 && metrics.runBests.longestKm === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Log your first lift or run to establish baseline personal records.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-default)] text-sm">
              {metrics.topLiftPrs.map((pr) => (
                <div key={pr.name} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{pr.name}</span>
                  <span className="tabular text-xs font-semibold text-[var(--gym-text)] shrink-0">
                    {convertWeight(pr.e1rm, units)} {weightUnit} e1RM
                  </span>
                </div>
              ))}
              {metrics.runBests.longestKm > 0 && (
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="font-medium">Longest Run</span>
                  <span className="tabular text-xs font-semibold text-[var(--run-text)]">
                    {convertDistance(metrics.runBests.longestKm, units).toFixed(2)} {distUnit}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Recent Activity</h2>
          <Link
            to="/progress"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] hover:underline"
          >
            Full history
            <ArrowRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        {metrics.recent.length === 0 ? (
          <EmptyState
            icon={<Dumbbell size={18} strokeWidth={1.5} />}
            title="No workouts or runs logged yet"
            description="Start an empty workout or record a GPS run to build your training log."
            actionLabel="Start workout"
            onAction={() => navigate("/gym/workout/empty")}
          />
        ) : (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] overflow-hidden">
            {metrics.recent.map((item) => (
              <ListRow
                key={item.id}
                onClick={() => navigate(item.type === "workout" ? "/gym" : "/running")}
                leading={
                  item.type === "workout" ? (
                    <div className="w-10 h-10 rounded-[8px] bg-[var(--gym-muted)] text-[var(--gym-text)] flex items-center justify-center">
                      <Dumbbell size={18} strokeWidth={1.5} />
                    </div>
                  ) : (
                    <MiniRouteSvg points={item.routePoints} />
                  )
                }
                title={item.title}
                subtitle={`${new Date(item.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })} · ${item.subtitle}`}
                trailing={
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={item.type === "workout" ? "gym" : "run"}>{item.trailingTop}</Badge>
                    <span className="text-xs text-[var(--text-tertiary)] tabular">{item.trailingBottom}</span>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
