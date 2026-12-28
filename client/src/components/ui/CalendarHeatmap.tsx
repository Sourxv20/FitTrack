import React from "react";

export interface HeatmapDay {
  date: string; // YYYY-MM-DD
  gymCount: number;
  runCount: number;
}

interface CalendarHeatmapProps {
  days: HeatmapDay[];
  runningOnly?: boolean;
  weeks?: number;
  streak?: number;
}

export const CalendarHeatmap: React.FC<CalendarHeatmapProps> = ({
  days,
  runningOnly = false,
  weeks = 12,
  streak = 0,
}) => {
  const dayMap = new Map<string, HeatmapDay>();
  for (const d of days) {
    dayMap.set(d.date, d);
  }

  const totalCells = weeks * 7;
  const [today] = React.useState(() => new Date());
  const cells: HeatmapDay[] = [];

  for (let i = totalCells - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
      dt.getDate()
    ).padStart(2, "0")}`;
    cells.push(dayMap.get(iso) || { date: iso, gymCount: 0, runCount: 0 });
  }

  const getCellStyle = (cell: HeatmapDay): string => {
    const total = cell.gymCount + cell.runCount;
    if (total === 0) return "bg-[var(--bg-raised)] border-[var(--border-default)]";
    if (cell.gymCount > 0 && cell.runCount > 0) return "bg-[var(--accent)] border-transparent";
    if (cell.gymCount > 0) return "bg-[var(--gym)] border-transparent";
    return "bg-[var(--run)] border-transparent";
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">Consistency</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Last {weeks} weeks {runningOnly ? "of running" : "across gym and running"}
          </p>
        </div>
        <div className="text-xs font-medium tabular text-[var(--text-primary)] px-2.5 py-1 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-default)]">
          {runningOnly ? "Run days" : "Streak"}{" "}
          <span className="font-bold text-[var(--accent-text)]">{streak}d</span>
        </div>
      </div>

      <div
        className="grid gap-1 overflow-x-auto pb-1"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(12px, 1fr))` }}
        role="img"
        aria-label={`Activity consistency heatmap for the last ${weeks} weeks`}
      >
        {Array.from({ length: weeks }).map((_, weekIdx) => (
          <div key={weekIdx} className="flex flex-col gap-1">
            {cells.slice(weekIdx * 7, weekIdx * 7 + 7).map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.gymCount} gym, ${cell.runCount} run`}
                className={`w-full aspect-square min-w-[12px] max-w-[18px] rounded-[8px] border ${getCellStyle(
                  cell
                )}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[8px] bg-[var(--bg-raised)] border border-[var(--border-default)]" />
          Rest
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[8px] bg-[var(--gym)]" />
          Gym
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[8px] bg-[var(--run)]" />
          Run
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-[8px] bg-[var(--accent)]" />
          Both
        </span>
      </div>
    </div>
  );
};
