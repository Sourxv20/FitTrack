import { useEffect, useState } from "react";
import type { WorkoutSession, Run } from "../../types";
import { useUnits } from "../../context/UnitsContext";
import { useAuth } from "../../context/AuthContext";
import { calculateVolume, convertDistance, convertWeight } from "../../utils/metrics";
import { Button, CalendarHeatmap, Input } from "../../components/ui";
import { loadPhotos, savePhotos, type LocalPhoto } from "../../services/localStore";
const day = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function Monthly({ workouts, runs }: { workouts: WorkoutSession[]; runs: Run[] }) {
  const [month, change] = useState(() => day(new Date()).slice(0, 7));
  const { units, weightUnit, distUnit, goals } = useUnits();
  const [year, num] = month.split("-").map(Number);
  const days = new Date(year, num, 0).getDate();
  const stats = (m: string) => {
    const lifts = workouts.filter((w) => day(new Date(w.startedAt)).startsWith(m));
    const jogs = runs.filter((r) => day(new Date(r.startedAt)).startsWith(m));
    return [
      lifts.length,
      convertDistance(
        jogs.reduce((n, r) => n + r.distanceKm, 0),
        units
      ),
      Math.round(
        convertWeight(
          lifts.reduce((n, w) => n + calculateVolume(w.sets), 0),
          units
        )
      ),
      Math.round([...lifts, ...jogs].reduce((n, x) => n + x.durationSeconds, 0) / 60),
    ];
  };
  const current = stats(month),
    prev = stats(day(new Date(year, num - 2, 1)).slice(0, 7));
  const targets = [
    Math.round((goals.weeklyWorkoutsTarget * days) / 7),
    Math.round(convertDistance((goals.weeklyRunKmTarget * days) / 7, units)),
  ];
  const [today] = useState(Date.now);
  const dates = [...new Set(runs.map((r) => day(new Date(r.startedAt))))];
  return (
    <section className="ft-panel ft-print space-y-5">
      <div className="flex items-center flex-wrap gap-3 justify-between">
        <h2 className="text-lg font-bold">Monthly training report</h2>
        <div className="flex gap-2">
          <input
            aria-label="Report month"
            type="month"
            className="ft-field"
            value={month}
            onChange={(e) => {
              if (e.target.value) change(e.target.value);
            }}
          />
          <Button variant="secondary" onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {["Workouts", "Distance · " + distUnit, "Volume · " + weightUnit, "Minutes"].map((label, i) => (
          <div key={label}>
            <p className="text-xs">{label}</p>
            <b className="block text-3xl font-display">{current[i].toLocaleString()}</b>
            <p className="text-xs text-[var(--text-secondary)]">
              {current[i] >= prev[i] ? "+" : ""}
              {+(current[i] - prev[i]).toFixed(2)} vs prior month
            </p>
            {i < 2 && (
              <>
                <progress className="w-full" value={current[i]} max={Math.max(1, targets[i])} />
                <p className="text-xs">
                  {Math.round((current[i] * 100) / Math.max(1, targets[i]))}% of monthly goal
                </p>
              </>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-[var(--text-secondary)]">
        Monthly goals use your weekly targets scaled to the number of days in {month}.
      </p>
      <h3 className="font-semibold">Running consistency · last 12 weeks</h3>
      <CalendarHeatmap
        runningOnly
        streak={dates.filter((d) => d >= day(new Date(today - 83 * 86400000))).length}
        days={dates.map((date) => ({ date, runCount: 1, gymCount: 0 }))}
      />
    </section>
  );
}
export function MuscleMap({ workouts }: { workouts: WorkoutSession[] }) {
  const groups: Record<string, number> = {};
  for (const w of workouts)
    for (const s of w.sets)
      if (s.completed !== false) {
        const group = s.exercise?.category || "Other";
        groups[group] = (groups[group] || 0) + 1;
      }
  const ordered = Object.entries(groups).sort((a, b) => b[1] - a[1]);
  const [selected, select] = useState("");
  const active = groups[selected] ? selected : ordered[0]?.[0];
  if (!active) return null;
  return (
    <section className="ft-panel grid sm:grid-cols-[1fr_2fr] gap-5">
      <svg
        viewBox="0 0 200 205"
        className="h-48 w-full"
        role="img"
        aria-label="Muscle groups shaded by completed sets"
      >
        {[0, 100].map((offset, i) => (
          <g key={i} transform={"translate(" + offset + " 0)"}>
            <circle cx="50" cy="18" r="13" fill="var(--text-tertiary)" />
            {[
              ["Shoulders", "M18 59Q17 35 41 35H59Q83 35 82 59L70 52H30Z"],
              [i ? "Back" : "Chest", "M29 48H71L67 74L50 79L33 74Z"],
              [i ? "Triceps" : "Biceps", "M18 58L29 54L25 86L12 112L8 108Z M82 58L71 54L75 86L88 112L92 108Z"],
              [i ? "Back" : "Core", "M33 76L50 81L67 76L70 109H30Z"],
              ["Legs", "M30 111H70L73 148L66 198H55L50 124L45 198H34L27 148Z"],
            ].map(([name, d], j) => (
              <path
                key={j}
                d={d}
                onClick={() => select(name)}
                style={{ cursor: "pointer" }}
                fill={name === active ? "var(--run)" : "var(--gym)"}
                opacity={name === active ? 1 : 0.14 + (0.75 * (groups[name] || 0)) / ordered[0][1]}
              >
                <title>{name}</title>
              </path>
            ))}
          </g>
        ))}
      </svg>
      <div>
        <h2 className="font-semibold">Muscle groups · completed sets</h2>
        <p className="text-sm my-2">
          {active} · {groups[active]} sets across{" "}
          {workouts.filter((w) => w.sets.some((s) => (s.exercise?.category || "Other") === active)).length}{" "}
          sessions
        </p>
        {ordered.map(([k, n]) => (
          <button
            key={k}
            className="grid grid-cols-[6rem_1fr_2rem] gap-3 text-xs py-1 w-full items-center text-left"
            onClick={() => select(k)}
            aria-pressed={active === k}
          >
            {k}
            <span
              className="rounded h-2"
              style={{
                background: active === k ? "var(--run)" : "var(--gym)",
                width: (n / ordered[0][1]) * 100 + "%",
              }}
            />
            {n}
          </button>
        ))}
      </div>
    </section>
  );
}
export function Photos() {
  const { isDemo } = useAuth();
  const [photos, setPhotos] = useState<LocalPhoto[]>([]),
    [date, setDate] = useState(() => day(new Date())),
    [error, setError] = useState("");
  useEffect(() => {
    if (!isDemo) void loadPhotos().then((p) => setPhotos(p || []));
  }, [isDemo]);
  if (isDemo) return <p className="text-sm">Sign in to keep a private photo timeline on this device.</p>;
  async function persist(items: LocalPhoto[]) {
    try {
      await savePhotos(items);
      setPhotos(items);
      setError("");
    } catch {
      setError("Unable to update photos. Check device storage.");
    }
  }
  return (
    <section className="ft-panel space-y-4">
      <h2 className="font-semibold">Photo timeline</h2>
      <p className="text-sm">
        Stored only in this browser for this account. Clearing site storage removes photos. Use a personal device.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <Input label="Date" value={date} onChange={(e) => setDate(e.target.value)} type="date" />
        <Input
          type="file"
          label="Add progress photo"
          accept="image/png,image/jpeg,image/webp"
          disabled={!date}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            try {
              const image = await createImageBitmap(file);
              const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
              const canvas = document.createElement("canvas");
              canvas.width = image.width * scale;
              canvas.height = image.height * scale;
              canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
              image.close();
              await persist(
                [{ date, id: crypto.randomUUID(), src: canvas.toDataURL("image/jpeg", 0.8) }, ...photos].sort(
                  (a, b) => b.date.localeCompare(a.date)
                )
              );
            } catch {
              setError("Choose a valid image.");
            }
          }}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {photos.map((p) => (
          <figure key={p.id}>
            <img alt={"Progress on " + p.date} className="rounded-xl w-full" src={p.src} />
            <figcaption className="text-xs py-2">
              {p.date}{" "}
              <button
                className="ft-link"
                onClick={() => {
                  if (confirm("Delete this photo?")) void persist(photos.filter((f) => f.id !== p.id));
                }}
              >
                Delete
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
