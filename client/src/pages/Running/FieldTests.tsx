import { useState, useEffect, useRef } from "react";
import { Button, Input } from "../../components/ui";
import { yoyoAudio as audio } from "../../utils/yoyoAudio";
import { readLocal, saveLibrary } from "../../services/sync";
import { ALL_YOYO_SHUTTLES } from "../../utils/yoyoIR1Config";
import { useAuth } from "../../context/AuthContext";
type Phase = { at: number; stage: number; speed: number; instruction: string; distance: number; shuttle: number };
type Score = {
  id: string;
  athlete: string;
  mode: string;
  seconds: number;
  meters: number;
  date: string;
  stage: number;
};
const modes = ["Yo-Yo IR2", "20 m beep test", "Sprint", "Yo-Yo IR1"];
function protocol(mode: string) {
  const phases: Phase[] = [];
  let at = 0,
    distance = 0;
  if (mode === "Sprint") return phases;
  const beep = mode === modes[1];
  const levels = beep
    ? [7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 13, 13, 13, 14, 14, 15, 15, 16, 16].map((n, i) => [
        i + 1,
        i ? 8.5 + i / 2 : 8,
        n,
      ])
    : mode === modes[3]
      ? ALL_YOYO_SHUTTLES.map((s) => [s.level, s.speedKmH, 1, s.shuttleNumberInLevel])
      : [
          [11, 13, 1],
          [15, 15, 1],
          [17, 16, 2],
          [18, 16.5, 3],
          [19, 17, 4],
          ...Array.from({ length: 10 }, (_, i) => [20 + i, 17.5 + i / 2, 8]),
        ];
  for (const [stage, speed, count, number] of levels) {
    for (let i = 1; i <= count; i++) {
      const shuttle = number || i;
      for (const instruction of beep ? ["Run 20 m"] : ["Run out", "Turn back"]) {
        phases.push({ at, stage, speed, instruction, distance, shuttle });
        at += 72000 / speed;
        distance += 20;
      }
      if (!beep) {
        phases.push({ at, stage, speed, instruction: "Recover", distance, shuttle });
        at += 10000;
      }
    }
  }
  phases.push({ ...phases[phases.length - 1], instruction: "Complete", at, distance });
  return phases;
}
export default function FieldTests() {
  const { user } = useAuth();
  const [mode, choose] = useState(modes[0]),
    [team, roster] = useState(""),
    [target, goal] = useState(20);
  const [scores, update] = useState(() => readLocal<Score[]>("athletics", []));
  const [active, start] = useState(false),
    [elapsed, tick] = useState(0),
    [remaining, setRemaining] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>(),
    [error, setError] = useState("");
  const clock = useRef(0),
    last = useRef(-1);
  const sprint = mode === "Sprint";
  const names = Array.from(
    new Set(
      team
        .split(",")
        .map((n) => n.trim())
        .filter(Boolean)
    )
  );
  useEffect(() => {
    if (!active) return;
    const phases = protocol(mode);
    const interval = setInterval(() => {
      const ms = performance.now() - clock.current;
      tick(ms);
      if (ms < 0) return;
      let i = Math.max(last.current, 0);
      while (phases[i + 1]?.at <= ms) i++;
      if (last.current !== i) {
        last.current = i;
        setPhase(phases[i]);
        if (i === 0) audio.playStartBeep();
        else if (phases[i].instruction === "Recover") audio.playShuttleEndBeep();
        else audio.playTurnBeep();
      }
    }, 30);
    return () => clearInterval(interval);
  }, [mode, active]);
  function begin() {
    audio.init();
    audio.setMuted(false);
    audio.playCountdownPip();
    last.current = -1;
    clock.current = performance.now() + 3000;
    tick(-3000);
    setError("");
    setRemaining(names.length ? names : [user?.name || "Me"]);
    setPhase(undefined);
    start(true);
  }
  function recordFinish(athlete: string) {
    const seconds = Math.max(0.01, Math.round((performance.now() - clock.current) / 10) / 100);
    const meters = sprint ? target : phase?.distance || 0;
    const row = {
      id: crypto.randomUUID(),
      athlete,
      mode,
      seconds,
      meters,
      date: new Date().toISOString(),
      stage: phase?.stage || 0,
    };
    const next = [row, ...scores];
    try {
      saveLibrary("athletics", next);
      update(next);
    } catch {
      setError("Storage unavailable. Record this result manually.");
      return;
    }
    const left = remaining.filter((n) => n !== athlete);
    setRemaining(left);
    if (!left.length) {
      start(false);
      audio.playTestEnd();
    }
  }
  const filtered = scores.filter((s) => s.mode === mode);
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <section className="ft-panel space-y-4">
        <h2 className="text-lg font-bold">Field tests</h2>
        {!active ? (
          <>
            <select
              className="ft-field"
              aria-label="Test protocol"
              value={mode}
              onChange={(e) => {
                choose(e.target.value);
                goal(e.target.value === "Sprint" ? 20 : 15);
              }}
            >
              {modes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <p className="text-sm">
              {sprint
                ? "Mark a straight course. Tap Finish as each athlete crosses the line."
                : mode === modes[1]
                  ? "Run one 20 m length per beep without a recovery break."
                  : "Run out and back between markers 20 m apart, then recover for 10 seconds."}{" "}
              Keep this screen visible. Timing is browser-based.
            </p>
            <Input
              type="number"
              min={1}
              max={sprint ? 1000 : 29}
              label={sprint ? "Sprint distance (m)" : "Target level"}
              value={target}
              onChange={(e) => goal(Math.min(sprint ? 1000 : 29, Math.max(1, Math.round(+e.target.value))))}
            />
            <Input
              label="Coach mode · optional athlete names"
              placeholder="Alex, Sam, Jo"
              value={team}
              onChange={(e) => roster(e.target.value)}
            />
            <p className="text-xs">
              Separate names with commas. Record results only with permission. Results stay in your account.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={begin}>Start test</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  audio.setMuted(false);
                  audio.playStartBeep();
                }}
              >
                Check audio
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="ft-feature">
              <div className="ft-kicker">{mode}</div>
              <div className="text-4xl font-bold my-3 tabular-nums">
                {elapsed < 0
                  ? Math.ceil(-elapsed / 1000)
                  : sprint
                    ? (elapsed / 1000).toFixed(2) + " s"
                    : phase?.instruction}
              </div>
              {phase && (
                <p>
                  Level {phase.stage} / {target} · {phase.speed} km/h · {phase.distance} m
                </p>
              )}
            </div>
            {remaining.map((n) => (
              <Button
                key={n}
                fullWidth
                disabled={elapsed < 0 || (!sprint && !phase?.distance)}
                onClick={() => recordFinish(n)}
              >
                Finish · {n}
              </Button>
            ))}
            <button className="ft-link" onClick={() => start(false)}>
              End without remaining scores
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
      <section className="ft-panel ft-print space-y-4">
        <div className="flex justify-between gap-2">
          <h2 className="font-bold">{mode} · Results</h2>
          <button className="ft-link" onClick={() => window.print()}>
            Print report
          </button>
        </div>
        {!filtered.length && <p className="text-sm">Complete a test to compare results for each athlete.</p>}
        {filtered.map((s, i) => {
          const previous = filtered
            .slice(i + 1)
            .find((p) => p.athlete === s.athlete && (!sprint || p.meters === s.meters));
          const delta = previous
            ? sprint
              ? +(s.seconds - previous.seconds).toFixed(2)
              : s.meters - previous.meters
            : null;
          return (
            <div key={s.id} className="border-b border-[var(--border-default)] pb-3 text-sm">
              <strong>
                {s.athlete} · {s.meters} m · {s.seconds} s
              </strong>
              <p className="text-xs text-[var(--text-secondary)]">
                {new Date(s.date).toLocaleDateString()} {s.stage ? "· Level " + s.stage : ""}{" "}
                {delta != null
                  ? "· " + (delta > 0 ? "+" : "") + delta + (sprint ? " s" : " m") + " vs previous"
                  : ""}
              </p>
              <button
                className="ft-link"
                onClick={() => {
                  if (confirm("Remove this result?")) {
                    const next = scores.filter((x) => x.id !== s.id);
                    saveLibrary("athletics", next);
                    update(next);
                  }
                }}
              >
                Remove
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
}
