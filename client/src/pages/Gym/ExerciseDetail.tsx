import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Play, Award } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip
} from "recharts";
import { exerciseService, workoutService } from "../../services/workoutService";
import { Exercise, WorkoutSession } from "../../types";
import { useUnits } from "../../context/UnitsContext";
import { convertWeight, epley1RM } from "../../utils/metrics";
import {
  Button,
  Badge,
  StatTile,
  ChartWrapper,
  chartAxisProps,
  chartGridProps,
  chartTooltipStyle,
  DataTable,
  SkeletonCard,
  ErrorState
} from "../../components/ui";

export const ExerciseDetail: React.FC = () => {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const navigate = useNavigate();
  const { units, weightUnit } = useUnits();

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!exerciseId) return;
      setLoading(true);
      setError(null);
      try {
        const [ex, hist] = await Promise.all([
          exerciseService.getExerciseById(exerciseId),
          workoutService.getHistory()
        ]);
        setExercise(ex);
        setHistory(Array.isArray(hist) ? hist : []);
      } catch (err: any) {
        setError(err?.message || "Exercise not found.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [exerciseId]);

  const stats = useMemo(() => {
    if (!exerciseId) return { bestE1rmKg: 0, bestWeightKg: 0, chart: [], rows: [] };
    let bestE1rmKg = 0;
    let bestWeightKg = 0;
    const rows: Array<{ id: string; date: string; session: string; set: string; e1rm: number }> = [];
    const byDate = new Map<string, number>();

    for (const sess of history) {
      const matching = (sess.sets || []).filter((s) => s.exerciseId === exerciseId && s.completed !== false);
      if (matching.length === 0) continue;
      let sessionPeakE1rm = 0;
      for (const s of matching) {
        const est = epley1RM(s.weightKg, s.reps);
        if (est > bestE1rmKg) bestE1rmKg = est;
        if (s.weightKg > bestWeightKg) bestWeightKg = s.weightKg;
        if (est > sessionPeakE1rm) sessionPeakE1rm = est;
        rows.push({
          id: `${sess.id}-${s.setNumber}-${s.weightKg}`,
          date: sess.startedAt.slice(0, 10),
          session: sess.title,
          set: `${convertWeight(s.weightKg, units)} ${weightUnit} × ${s.reps}`,
          e1rm: convertWeight(est, units)
        });
      }
      const d = sess.startedAt.slice(0, 10);
      const prev = byDate.get(d) || 0;
      if (sessionPeakE1rm > prev) byDate.set(d, sessionPeakE1rm);
    }

    const chart = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, e1rmKg]) => ({
        date: date.slice(5),
        e1rm: convertWeight(e1rmKg, units)
      }));

    return { bestE1rmKg, bestWeightKg, chart, rows };
  }, [exerciseId, history, units, weightUnit]);

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard className="h-64" />
      </div>
    );
  }

  if (error || !exercise) {
    return <ErrorState message={error || "Exercise not found."} onRetry={() => navigate("/gym")} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/gym"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft size={14} strokeWidth={1.5} /> Back to Gym
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{exercise.name}</h1>
            <Badge variant="gym">{exercise.category}</Badge>
            <Badge>{exercise.equipment}</Badge>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">{exercise.description}</p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => navigate(`/gym/workout/custom?exerciseId=${exercise.id}`)}
          leftIcon={<Play size={15} strokeWidth={1.5} />}
        >
          Train Exercise
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile
          label="Best Estimated 1RM"
          value={convertWeight(stats.bestE1rmKg, units)}
          unit={weightUnit}
          domain="gym"
          icon={<Award size={16} strokeWidth={1.5} />}
        />
        <StatTile
          label="Heaviest Set"
          value={convertWeight(stats.bestWeightKg, units)}
          unit={weightUnit}
        />
        <StatTile
          label="Logged Sets"
          value={stats.rows.length}
        />
      </div>

      {stats.chart.length > 0 && (
        <ChartWrapper title="Estimated 1RM Progression" subtitle={`Epley 1RM in ${weightUnit}`}>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.chart}>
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
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 space-y-3">
          <h2 className="text-base font-semibold">Technique Cues</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-[var(--text-secondary)]">
            {exercise.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">Set History</h2>
          {stats.rows.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-5 text-sm text-[var(--text-secondary)]">
              No sets recorded yet for {exercise.name}.
            </div>
          ) : (
            <DataTable
              caption="Set history"
              rowKey={(r) => r.id}
              data={stats.rows.slice(0, 15)}
              columns={[
                { key: "date", header: "Date", render: (r) => r.date },
                { key: "session", header: "Session", render: (r) => r.session },
                { key: "set", header: "Load × Reps", render: (r) => r.set },
                { key: "e1rm", header: `e1RM (${weightUnit})`, align: "right", render: (r) => r.e1rm }
              ]}
            />
          )}
        </section>
      </div>
    </div>
  );
};
