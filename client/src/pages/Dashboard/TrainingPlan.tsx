import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Footprints, Dumbbell } from "lucide-react";
import { Button, Input, Sheet } from "../../components/ui";
import { workoutService } from "../../services/workoutService";
import { loadRoutines, loadActiveWorkoutDraft, loadActiveRunDraft } from "../../services/localStore";
import { readLocal, saveLibrary } from "../../services/sync";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
import type { WorkoutPlan } from "../../types";
import { DEMO_ROUTINES } from "../../data/demoSeed";
export const localDay = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
type Entry = { name: string; path: string; detail: string };
const run = { name: "Outdoor run", path: "/running", detail: "GPS tracking and intervals" };
const empty = { name: "Freestyle workout", path: "/gym/workout/empty", detail: "Build your session as you go" };
const rest = { name: "Rest day", path: "/progress", detail: "Look back at your training" };
export function TrainingPlan() {
  const { isDemo } = useAuth(),
    { goals, setGoals, distUnit, units } = useUnits();
  const nav = useNavigate(),
    [params, setParams] = useSearchParams();
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [calendar, setCalendar] = useState(() => readLocal<Record<string, Entry>>("calendar", {}));
  const [draft, setDraft] = useState<Entry>();
  const [open, show] = useState(false),
    [date, setDate] = useState(() => localDay(new Date()));
  const [choice, choose] = useState(run.path);
  const [focus, setFocus] = useState(() => readLocal("preferences", { focus: "Balanced training" }).focus);
  useEffect(() => {
    let alive = true;
    Promise.all([workoutService.getPlans(), loadActiveWorkoutDraft(), loadActiveRunDraft()]).then(
      ([list, w, r]) => {
        if (!alive) return;
        setPlans(list);
        if (r && (!w || r.updatedAt > w.updatedAt))
          setDraft({ name: "Your run", path: "/running", detail: "Open your interrupted session" });
        else if (w)
          setDraft({
            name: w.title,
            path: "/gym/workout/" + w.planId + "?resume=1",
            detail: "Resume your saved sets",
          });
      }
    );
    return () => {
      alive = false;
    };
  }, []);
  const gym = plans.map((plan) =>
    plan.type === "Rest"
      ? rest
      : {
          name: plan.title,
          path: "/gym/workout/" + plan.id,
          detail: plan.exercises.length + " exercises  ·  " + plan.duration,
        }
  );
  const options = [
    run,
    empty,
    rest,
    ...gym.filter((e) => e !== rest),
    ...loadRoutines(isDemo, isDemo ? DEMO_ROUTINES : []).map((x) => ({
      name: x.name,
      path: "/gym/workout/routine-" + x.id,
      detail: x.exerciseIds.length + " exercises",
    })),
  ];
  const [today] = useState(() => new Date());
  const byDay = (d: Date) =>
    calendar[localDay(d)] ||
    (focus === "Running" && [2, 4, 6].includes(d.getDay())
      ? run
      : gym[plans.findIndex((p) => p.dayOfWeek === d.toLocaleDateString("en-US", { weekday: "long" }))]) ||
    empty;
  const target = draft || byDay(today);
  const upcoming = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    return d;
  });
  return (
    <>
      <section className="ft-feature">
        <div className="relative z-10">
          <p className="ft-kicker">
            {draft ? "IN PROGRESS" : "TODAY’S PLAN"} · {focus}
          </p>
          <h2 className="mt-3 text-4xl sm:text-5xl font-display font-bold uppercase">{target.name}</h2>
          <p className="mt-2 text-sm text-slate-300">{target.detail}</p>
          <div className="mt-6 flex flex-wrap gap-3 items-center">
            <Button size="lg" onClick={() => nav(target.path)} rightIcon={<ArrowUpRight size={18} />}>
              {draft
                ? "Resume"
                : target === run || target.path === "/running"
                  ? "Open run"
                  : target.path === "/progress"
                    ? "View progress"
                    : "Start workout"}
            </Button>
            <button className="flex items-center gap-2 font-semibold text-sm p-2" onClick={() => show(true)}>
              <CalendarDays size={16} />
              Plan week
            </button>
          </div>
        </div>
        <svg className="ft-track" aria-hidden="true" viewBox="0 0 360 250">
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={"M " + (30 + i * 19) + " 300 V 165 a 145 145 0 0 1 145 -145 H 460"}
              transform={"translate(0," + (i * 15 - 24) + ")"}
              fill="none"
              stroke={i === 3 ? "#c6ff3d" : "#7181a2"}
              strokeWidth={i === 3 ? 9 : 2}
            />
          ))}
        </svg>
      </section>
      <Sheet
        title="Training calendar"
        subtitle="Choose a day and assign a session"
        isOpen={open}
        onClose={() => show(false)}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-7 gap-1">
            {upcoming.map((d) => (
              <button
                key={localDay(d)}
                className="ft-day"
                aria-pressed={localDay(d) === date}
                title={byDay(d).name}
                onClick={() => {
                  setDate(localDay(d));
                  choose(byDay(d).path);
                }}
              >
                {d.toLocaleDateString("en-US", { weekday: "short" })}
                <strong>{d.getDate()}</strong>
                {byDay(d).path === "/running" ? (
                  <Footprints size={15} />
                ) : byDay(d).path === "/progress" ? (
                  "–"
                ) : (
                  <Dumbbell size={15} />
                )}
              </button>
            ))}
          </div>
          <Input type="date" label="Training date" value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="text-sm">
            Session
            <select className="ft-field" value={choice} onChange={(e) => choose(e.target.value)}>
              {options.map((x) => (
                <option key={x.path} value={x.path}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <Button
            fullWidth
            disabled={!date}
            onClick={() => {
              const updated = { ...calendar, [date]: options.find((e) => e.path === choice)! };
              saveLibrary("calendar", updated);
              setCalendar(updated);
              show(false);
            }}
          >
            Schedule session
          </Button>
          {Object.entries(calendar)
            .sort()
            .map(([day, item]) => (
              <div className="flex gap-3 justify-between text-sm" key={day}>
                <span>
                  {day} · {item.name}
                </span>
                <button
                  className="ft-link"
                  onClick={() => {
                    const next = { ...calendar };
                    delete next[day];
                    saveLibrary("calendar", next);
                    setCalendar(next);
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          <button
            className="ft-link"
            onClick={() => {
              show(false);
              setParams({ welcome: "1" });
            }}
          >
            Edit training focus
          </button>
        </div>
      </Sheet>
      <Sheet
        title="Set your training focus"
        subtitle="Adjust your weekly targets at any time."
        isOpen={params.has("welcome")}
        onClose={() => setParams({})}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const f = String(data.get("focus"));
            saveLibrary("preferences", { focus: f });
            setFocus(f);
            setGoals({
              ...goals,
              weeklyWorkoutsTarget: Number(data.get("workouts")),
              weeklyRunKmTarget: Number(data.get("runs")) * (units === "imperial" ? 1.609344 : 1),
            });
            setParams({});
          }}
        >
          <select className="ft-field" aria-label="Training focus" name="focus" defaultValue={focus}>
            {["Balanced training", "Strength", "Running"].map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <Input
            name="workouts"
            label="Workouts per week"
            type="number"
            min={1}
            max={30}
            required
            defaultValue={goals.weeklyWorkoutsTarget}
          />
          <Input
            name="runs"
            label={"Running distance per week (" + distUnit + ")"}
            min={1}
            type="number"
            required
            defaultValue={Math.round(goals.weeklyRunKmTarget / (units === "imperial" ? 1.609344 : 1))}
          />
          <Button fullWidth type="submit">
            Save my plan
          </Button>
        </form>
      </Sheet>
    </>
  );
}
