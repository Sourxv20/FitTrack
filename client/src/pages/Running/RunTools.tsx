import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Run, RoutePoint } from "../../types";
import { convertDistance, formatPaceFromSec, haversineMeters } from "../../utils/metrics";
import { useUnits } from "../../context/UnitsContext";
import { Button, Input, Toggle } from "../../components/ui";
import { formatDuration } from "../../utils/formatters";

export const defaults = {
  shoe: "",
  routeName: "",
  work: 60,
  rest: 30,
  rounds: 6,
  audio: false,
  privateRoute: false,
};
export type Options = typeof defaults;
type Config = { options: Options; runs: Run[] };
export function RunSettings({
  options,
  setOptions,
  runs,
  intervals,
}: Config & { setOptions: (o: Options) => void; intervals: boolean }) {
  const { units, distUnit } = useUnits();
  const shoes = [...new Set(runs.map((r) => r.shoe).filter(Boolean))];
  const routes = [...new Set(runs.map((r) => r.routeName).filter(Boolean))];
  return (
    <details className="ft-details" open={intervals || undefined}>
      <summary>Routes, shoes & privacy</summary>
      <div className="space-y-4 pt-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input
            label="Route name"
            list="route-list"
            maxLength={80}
            placeholder="Riverside loop"
            value={options.routeName}
            onChange={(e) => setOptions({ ...options, routeName: e.target.value })}
          />
          <datalist id="route-list">
            {routes.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
          <Input
            label="Running shoes"
            list="shoe-list"
            maxLength={80}
            placeholder="Daily trainers"
            value={options.shoe}
            onChange={(e) => setOptions({ ...options, shoe: e.target.value })}
          />
          <datalist id="shoe-list">
            {shoes.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </div>
        {shoes.map((s) => (
          <p key={s} className="text-xs">
            {s} ·{" "}
            {convertDistance(
              runs.filter((r) => r.shoe === s && !r.simulated).reduce((n, r) => n + r.distanceKm, 0),
              units
            ).toFixed(1)}{" "}
            {distUnit}
          </p>
        ))}
        {intervals && (
          <div className="grid grid-cols-3 gap-2">
            {(["work", "rest", "rounds"] as const).map((k, i) => (
              <Input
                type="number"
                min={1}
                max={i === 2 ? 99 : 3600}
                key={k}
                label={["Work (s)", "Rest (s)", "Rounds"][i]}
                value={options[k]}
                onChange={(e) =>
                  setOptions({
                    ...options,
                    [k]: Math.max(1, Math.min(i === 2 ? 99 : 3600, Math.floor(+e.target.value))),
                  })
                }
              />
            ))}
          </div>
        )}
        <Toggle
          label="Voice cues"
          description="Announce kilometres and interval changes"
          checked={options.audio}
          onChange={(audio) => setOptions({ ...options, audio })}
        />
        <Toggle
          label="Keep location private"
          description="Skip route storage and GPS drafts. Only totals are saved."
          checked={options.privateRoute}
          onChange={(privateRoute) => setOptions({ ...options, privateRoute })}
        />
      </div>
    </details>
  );
}
export function RunLive({
  points,
  elapsed,
  meters,
  goal,
  options,
  intervals,
  paused,
}: {
  points: RoutePoint[];
  elapsed: number;
  meters: number;
  goal: number;
  options: Options;
  intervals: boolean;
  paused: boolean;
}) {
  const { work, rest, rounds } = options;
  const { units, distUnit } = useUnits();
  const cycle = work + rest,
    round = Math.floor(elapsed / cycle) + 1,
    position = elapsed % cycle;
  const phase =
    round > rounds
      ? "Intervals complete"
      : (position < work ? "Work" : "Recover") + " · " + round + " of " + rounds;
  const km = Math.floor(meters / 1000);
  const last = useRef({ km: 0, phase: "" });
  useEffect(() => {
    if (!options.audio || paused || !("speechSynthesis" in window)) return;
    const cue = [
      km > last.current.km ? km + " kilometres" : "",
      intervals && last.current.phase !== phase ? phase : "",
    ]
      .filter(Boolean)
      .join(". ");
    if (cue) speechSynthesis.speak(new SpeechSynthesisUtterance(cue));
    last.current = { km, phase };
  }, [km, phase, intervals, paused, options.audio]);
  const recent = points.slice(-61);
  const speeds = recent.slice(1).map((p, i) => {
    const prev = recent[i],
      dt = Number(p.timestamp) - Number(prev.timestamp);
    return dt > 0 && p.segment === prev.segment
      ? (haversineMeters(prev.latitude, prev.longitude, p.latitude, p.longitude) * 3600) / dt
      : 0;
  });
  const speed = speeds.at(-1) || 0;
  return (
    <div className="space-y-2 text-xs">
      {intervals && (
        <p className="text-lg font-semibold">
          {phase} {round <= rounds && " · " + (position < work ? work - position : cycle - position) + "s"}
        </p>
      )}
      {goal > 0 && (
        <div>
          Distance goal · {Math.round((meters / goal) * 100)}%
          <progress className="w-full" value={meters} max={goal} />
        </div>
      )}
      <div className="flex justify-between">
        <span>
          Speed · {convertDistance(speed, units).toFixed(1)} {distUnit}/h
        </span>
        <span>Pace · {formatPaceFromSec(speed ? 3600 / speed : 0, units)}</span>
      </div>
      <svg
        aria-label="Live speed and pace"
        viewBox="0 0 300 52"
        className="w-full h-20"
        preserveAspectRatio="none"
      >
        <polyline
          stroke="var(--run)"
          strokeWidth="2"
          fill="none"
          points={speeds.map((s, i) => i * 5 + "," + (51 - Math.min(50, s * 2))).join(" ")}
        />
        <polyline
          stroke="var(--gym)"
          strokeWidth="2"
          fill="none"
          points={speeds.map((s, i) => i * 5 + "," + (51 - Math.min(50, s ? 540 / s : 0))).join(" ")}
        />
      </svg>
    </div>
  );
}
export function RunRecap({ run, runs }: { run: Run; runs: Run[] }) {
  const { units, distUnit } = useUnits();
  const previous = runs.find(
    (r) => r.routeName && r.routeName === run.routeName && r.startedAt < run.startedAt && !r.simulated
  );
  const points = run.routePoints || [];
  let gain = 0,
    loss = 0,
    count = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i],
      q = points[i - 1];
    if (p.altitude == null || q.altitude == null || p.segment !== q.segment) continue;
    count++;
    const diff = p.altitude - q.altitude;
    if (diff > 0) gain += diff;
    else loss -= diff;
  }
  const title = convertDistance(run.distanceKm, units).toFixed(2) + " " + distUnit;
  const stats =
    formatDuration(run.durationSeconds) +
    "   /   " +
    formatPaceFromSec(run.durationSeconds / run.distanceKm, units);
  const [message, setMessage] = useState("");
  async function share(download = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 720;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#0A0E17";
    ctx.fillRect(0, 0, 1080, 720);
    ctx.fillStyle = "#C6FF3D";
    ctx.font = "bold 42px Arial";
    ctx.fillText("FITTRACK   /   " + (run.simulated ? "SIMULATION" : "RUN"), 68, 100);
    ctx.fillStyle = "white";
    ctx.font = "bold 120px Arial";
    ctx.fillText(title, 64, 355);
    ctx.font = "50px Arial";
    ctx.fillText(stats, 70, 462);
    ctx.fillStyle = "#FF7A45";
    ctx.fillRect(70, 565, 920, 6);
    ctx.font = "34px Arial";
    ctx.fillStyle = "white";
    ctx.fillText(new Date(run.startedAt).toLocaleDateString(), 70, 650);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    if (!blob) return;
    const file = new File([blob], "fittrack-run.png", { type: "image/png" });
    if (!download && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => {});
      return;
    }
    const link = document.createElement("a");
    link.download = file.name;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    setMessage("Card downloaded without location data.");
  }
  return (
    <div className="text-sm space-y-2">
      <p>
        {[
          run.routeName,
          run.shoe,
          count ? "Elevation +" + Math.round(gain) + " m / −" + Math.round(loss) + " m" : "",
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {previous && (
        <p>
          Previous run on this route · {convertDistance(previous.distanceKm, units).toFixed(2)} {distUnit} ·{" "}
          {formatDuration(previous.durationSeconds)} ·{" "}
          {formatPaceFromSec(previous.durationSeconds / previous.distanceKm, units)}
        </p>
      )}
      <Button variant="secondary" onClick={() => void share()} leftIcon={<Share2 size={16} />}>
        Share run card
      </Button>{" "}
      <Button variant="ghost" aria-label="Download run card" onClick={() => void share(true)}>
        <Download size={16} />
      </Button>
      <p role="status">{message}</p>
    </div>
  );
}
