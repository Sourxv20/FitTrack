import type { WorkoutSet, Exercise } from "../../types";
import { convertWeight } from "../../utils/metrics";
import { useUnits } from "../../context/UnitsContext";
type Row = Omit<WorkoutSet, "exerciseId">;
export function SetTools({
  exercise,
  rows,
  last,
  all,
  update,
  replace,
}: {
  exercise: Exercise;
  rows: Row[];
  last: Pick<Row, "weightKg" | "reps">[];
  all: Exercise[];
  update: (rows: Row[]) => void;
  replace: (ex: Exercise) => void;
}) {
  const { units, weightUnit } = useUnits();
  const prev = last[0];
  const suggested = prev && {
    weightKg: prev.weightKg + (prev.reps >= 10 && prev.weightKg > 0 ? 2.5 : 0),
    reps: prev.reps >= 10 && prev.weightKg > 0 ? 8 : prev.reps + 1,
  };
  const volume = (sets: typeof last) =>
    Math.round(
      convertWeight(
        sets.reduce((s, v) => s + v.reps * v.weightKg, 0),
        units
      )
    );
  const patch = (i: number, data: Partial<Row>) => update(rows.map((s, j) => (i === j ? { ...s, ...data } : s)));
  return (
    <div className="text-xs px-4 py-3 space-y-2">
      {suggested && (
        <div className="flex gap-2 flex-wrap justify-between items-center">
          <span>
            Volume · {volume(rows.filter((r) => r.completed))} / {volume(last)} {weightUnit} last time
          </span>
          <button
            type="button"
            className="ft-link"
            onClick={() => update(rows.map((s) => (s.completed ? s : { ...s, ...suggested })))}
          >
            Try {convertWeight(suggested.weightKg, units)} {weightUnit} × {suggested.reps} on remaining sets
          </button>
        </div>
      )}
      <details className="ft-details">
        <summary>Set types, effort & alternatives</summary>
        <p className="mt-2">
          RPE is effort from 1–10. RIR is reps left in reserve. Supersets and drop sets skip the rest timer.
        </p>
        <div className="grid grid-cols-[2rem_1fr_4rem_4rem] gap-2 items-center mt-3">
          <span>Set</span>
          <span>Type</span>
          <span>RPE</span>
          <span>RIR</span>
          {rows.map((row, i) => (
            <div key={i} className="contents">
              <span>{i + 1}</span>
              <select
                className="ft-field"
                aria-label={"Set type " + (i + 1)}
                value={row.setType || "standard"}
                onChange={(e) => patch(i, { setType: e.target.value as Row["setType"] })}
              >
                <option value="standard">Standard</option>
                <option value="superset">Superset</option>
                <option value="drop">Drop set</option>
              </select>
              {(["effort", "repsInReserve"] as const).map((k) => (
                <input
                  key={k}
                  className="ft-field"
                  type="number"
                  aria-label={k + " " + (i + 1)}
                  min={k === "effort" ? 1 : 0}
                  max={10}
                  value={row[k] ?? ""}
                  onChange={(e) =>
                    patch(i, {
                      [k]:
                        e.target.value === ""
                          ? undefined
                          : Math.max(k === "effort" ? 1 : 0, Math.min(10, Math.round(+e.target.value))),
                    })
                  }
                />
              ))}
            </div>
          ))}
        </div>
        <select
          className="ft-field mt-3"
          aria-label="Choose exercise alternative"
          disabled={rows.some((s) => s.completed)}
          value=""
          onChange={(e) => {
            const ex = all.find((x) => x.id === e.target.value);
            if (ex) replace(ex);
          }}
        >
          <option value="">Swap before first set · {exercise.category}</option>
          {all
            .filter((x) => x.category === exercise.category && x.id !== exercise.id)
            .map((x) => (
              <option value={x.id} key={x.id}>
                {x.equipment} · {x.name}
              </option>
            ))}
        </select>
      </details>
    </div>
  );
}
