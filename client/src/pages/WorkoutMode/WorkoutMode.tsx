import { SetTools } from "./SetTools";
import { useDraft } from "../../utils/useDraft";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUp, ArrowDown, Check, Plus, Trash2, Timer, Award, Search, Save } from "lucide-react";
import { workoutService, exerciseService } from "../../services/workoutService";
import { Exercise, WorkoutSession, WorkoutSet } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
import { useToast } from "../../context/ToastContext";
import { DEMO_ROUTINES } from "../../data/demoSeed";
import {
  clearActiveWorkoutDraft,
  loadActiveWorkoutDraft,
  loadRoutines,
  saveActiveWorkoutDraft,
  saveRoutines,
} from "../../services/localStore";
import { calculateVolume, convertWeight, epley1RM, toKg } from "../../utils/metrics";
import { formatDuration } from "../../utils/formatters";
import { playRestTimerBeep } from "../../utils/audio";
import { Button, Input, Badge, Sheet, EmptyState } from "../../components/ui";

interface SetRow {
  setType?: WorkoutSet["setType"];
  effort?: number;
  repsInReserve?: number;
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

interface ActiveExerciseBlock {
  exercise: Exercise;
  sets: SetRow[];
}

export const WorkoutMode: React.FC = () => {
  const { planId } = useParams<{ planId: string }>();
  const [searchParams] = useSearchParams();
  const customExerciseId = searchParams.get("exerciseId");
  const isResuming = searchParams.get("resume") === "1";

  const { isDemo, user } = useAuth();
  const { units, weightUnit } = useUnits();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [workoutTitle, setWorkoutTitle] = useState("Workout Session");
  const [blocks, setBlocks] = useState<ActiveExerciseBlock[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [isResting, setIsResting] = useState(false);

  const [addExOpen, setAddExOpen] = useState(false);
  const [exSearch, setExSearch] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedRoutineDone, setSavedRoutineDone] = useState(false);

  // Previous best lookup per exerciseId from user's history
  const previousBestMap = useMemo(() => {
    const map = new Map<
      string,
      {
        lastSets: Array<{ weightKg: number; reps: number }>;
        bestWeight: number;
        bestReps: number;
        bestE1rm: number;
      }
    >();
    // history is newest first
    for (const session of history) {
      for (const s of session.sets || []) {
        if (s.completed === false) continue;
        const entry = map.get(s.exerciseId) || {
          lastSets: [],
          bestWeight: 0,
          bestReps: 0,
          bestE1rm: 0,
        };
        const est = epley1RM(s.weightKg, s.reps);
        if (s.weightKg > entry.bestWeight) entry.bestWeight = s.weightKg;
        if (s.reps > entry.bestReps) entry.bestReps = s.reps;
        if (est > entry.bestE1rm) entry.bestE1rm = est;
        map.set(s.exerciseId, entry);
      }
    }
    // Capture most recent session sets per exercise
    for (const exId of map.keys()) {
      for (const session of history) {
        const exSets = (session.sets || []).filter((s) => s.exerciseId === exId);
        if (exSets.length > 0) {
          const entry = map.get(exId)!;
          entry.lastSets = exSets.map((s) => ({ weightKg: s.weightKg, reps: s.reps }));
          break;
        }
      }
    }
    return map;
  }, [history]);

  // Initialize workout blocks & load exercise catalog + history
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const [exCatalog, hist] = await Promise.all([
          exerciseService.getExercises(),
          workoutService.getHistory(),
        ]);
        if (!mounted) return;
        setAllExercises(exCatalog);
        setHistory(Array.isArray(hist) ? hist : []);

        if (isResuming) {
          const draft = await loadActiveWorkoutDraft();
          if (draft) {
            setWorkoutTitle(draft.title);
            setElapsedSeconds(draft.elapsedSeconds);
            setBlocks(draft.exercises);
            return;
          }
        }

        if (customExerciseId) {
          const ex = exCatalog.find((e) => e.id === customExerciseId) || exCatalog[0];
          setWorkoutTitle(ex.name);
          setBlocks([
            {
              exercise: ex,
              sets: Array.from({ length: ex.sets || 3 }, (_, i) => ({
                setNumber: i + 1,
                weightKg: 0,
                reps: 10,
                completed: false,
              })),
            },
          ]);
          return;
        }

        if (planId === "empty") {
          setWorkoutTitle("Empty Workout");
          setBlocks([]);
          return;
        }

        if (planId && planId.startsWith("routine-")) {
          const rId = planId.replace("routine-", "");
          const routines = loadRoutines(isDemo, DEMO_ROUTINES);
          const found = routines.find((r) => r.id === rId);
          if (found) {
            setWorkoutTitle(found.name);
            const loadedBlocks: ActiveExerciseBlock[] = found.exerciseIds
              .map((id) => exCatalog.find((e) => e.id === id))
              .filter((e): e is Exercise => Boolean(e))
              .map((ex) => ({
                exercise: ex,
                sets: Array.from({ length: found.defaultSets || 3 }, (_, i) => ({
                  setNumber: i + 1,
                  weightKg: 0,
                  reps: 8,
                  completed: false,
                })),
              }));
            setBlocks(loadedBlocks);
            return;
          }
        }

        const plans = await workoutService.getPlans();
        const target = plans.find((p) => p.id === planId) || plans[0];
        if (target) {
          setWorkoutTitle(target.title);
          setBlocks(
            target.exercises.map((pe) => ({
              exercise: pe.exercise,
              sets: Array.from({ length: pe.targetSets || 3 }, (_, i) => ({
                setNumber: i + 1,
                weightKg: 0,
                reps: parseInt(pe.targetReps.split("-")[0], 10) || 8,
                completed: false,
              })),
            }))
          );
        }
      } catch (err) {
        console.error("Workout init error:", err);
        showToast("Failed to prepare workout.", "error");
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, [planId, customExerciseId, isResuming, isDemo, showToast]);

  // Main workout timer
  useEffect(() => {
    if (summaryOpen) return;
    const t = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [summaryOpen]);

  // Rest timer countdown
  useEffect(() => {
    if (!isResting) return;
    if (restSecondsLeft <= 0) {
      setIsResting(false);
      playRestTimerBeep();
      if ("vibrate" in navigator) {
        try {
          navigator.vibrate([150, 80, 150]);
        } catch {
          // ignore
        }
      }
      showToast("Rest complete. Ready for next set.", "info");
      return;
    }
    const t = setInterval(() => setRestSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [isResting, restSecondsLeft, showToast]);

  useDraft(
    !summaryOpen && !saving && blocks.length > 0,
    { planId: planId || "empty", title: workoutTitle, elapsedSeconds, exercises: blocks },
    saveActiveWorkoutDraft
  );

  const isSetPR = useCallback(
    (exerciseId: string, set: SetRow): boolean => {
      if (!set.completed || set.weightKg <= 0 || set.reps <= 0) return false;
      const hist = previousBestMap.get(exerciseId);
      if (!hist) return false; // only flag PR when beating an existing record
      const est = epley1RM(set.weightKg, set.reps);
      return est > hist.bestE1rm || set.weightKg > hist.bestWeight;
    },
    [previousBestMap]
  );

  const toggleSetCompleted = (blockIdx: number, setIdx: number) => {
    const block = blocks[blockIdx];
    const set = block.sets[setIdx];
    if (!set.completed) {
      const standard = !set.setType || set.setType === "standard";
      setIsResting(standard);
      setRestSecondsLeft(standard ? block.exercise.restSeconds || 90 : 0);
    }
    setBlocks((prev) =>
      prev.map((b, i) =>
        i !== blockIdx
          ? b
          : { ...b, sets: b.sets.map((s, j) => (j === setIdx ? { ...s, completed: !s.completed } : s)) }
      )
    );
  };

  const updateSetField = (blockIdx: number, setIdx: number, field: "weightKg" | "reps", rawVal: number) => {
    const safeVal = Number.isFinite(rawVal) && rawVal >= 0 ? rawVal : 0;
    const storedKg = field === "weightKg" ? toKg(safeVal, units) : safeVal;
    setBlocks((prev) =>
      prev.map((blk, bIdx) =>
        bIdx !== blockIdx
          ? blk
          : {
              ...blk,
              sets: blk.sets.map((s, sIdx) => (sIdx === setIdx ? { ...s, [field]: storedKg } : s)),
            }
      )
    );
  };

  const addSet = (blockIdx: number) => {
    setBlocks((prev) =>
      prev.map((blk, bIdx) => {
        if (bIdx !== blockIdx) return blk;
        const last = blk.sets[blk.sets.length - 1] || { weightKg: 0, reps: 8 };
        return {
          ...blk,
          sets: [
            ...blk.sets,
            {
              setNumber: blk.sets.length + 1,
              weightKg: last.weightKg,
              reps: last.reps,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const removeSet = (blockIdx: number, setIdx: number) => {
    setBlocks((prev) =>
      prev.map((blk, bIdx) => {
        if (bIdx !== blockIdx) return blk;
        const filtered = blk.sets.filter((_, idx) => idx !== setIdx).map((s, i) => ({ ...s, setNumber: i + 1 }));
        return { ...blk, sets: filtered };
      })
    );
  };

  const moveExercise = (blockIdx: number, dir: -1 | 1) => {
    const targetIdx = blockIdx + dir;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    setBlocks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(blockIdx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  };

  const removeExercise = (blockIdx: number) => {
    setBlocks((prev) => prev.filter((_, idx) => idx !== blockIdx));
  };

  const addExerciseToWorkout = (ex: Exercise) => {
    const prev = previousBestMap.get(ex.id);
    const defaultKg = prev?.lastSets[0]?.weightKg || 40;
    const defaultReps = prev?.lastSets[0]?.reps || 10;
    setBlocks((p) => [
      ...p,
      {
        exercise: ex,
        sets: [
          { setNumber: 1, weightKg: defaultKg, reps: defaultReps, completed: false },
          { setNumber: 2, weightKg: defaultKg, reps: defaultReps, completed: false },
          { setNumber: 3, weightKg: defaultKg, reps: defaultReps, completed: false },
        ],
      },
    ]);
    setAddExOpen(false);
    setExSearch("");
  };

  const completedSetsAll = useMemo(() => {
    const rows: Array<{ set: WorkoutSet; isPr: boolean; exName: string }> = [];
    for (const blk of blocks) {
      for (const s of blk.sets) {
        if (s.completed) {
          rows.push({
            exName: blk.exercise.name,
            isPr: isSetPR(blk.exercise.id, s),
            set: {
              exerciseId: blk.exercise.id,
              ...s,
              weightKg: s.weightKg,
              reps: s.reps,
              completed: true,
              exercise: {
                name: blk.exercise.name,
                category: blk.exercise.category,
                muscleGroup: blk.exercise.muscleGroup,
              },
            },
          });
        }
      }
    }
    return rows;
  }, [blocks, isSetPR]);

  const totalVolumeKg = useMemo(() => calculateVolume(completedSetsAll.map((r) => r.set)), [completedSetsAll]);

  const prCount = completedSetsAll.filter((r) => r.isPr).length;

  const handleFinishWorkout = async () => {
    if (completedSetsAll.length === 0) {
      showToast("Check off at least one set before finishing.", "warning");
      return;
    }
    setSaving(true);
    try {
      const userWeight = user?.profile?.weight || 74;
      const estimatedCalories = Math.max(0, Math.round((elapsedSeconds / 60) * (userWeight * 0.085)));
      const saved = await workoutService.saveSession({
        workoutPlanId:
          planId && !planId.startsWith("routine-") && planId !== "empty" && planId !== "custom" ? planId : null,
        title: workoutTitle.trim() || "Workout Session",
        durationSeconds: elapsedSeconds,
        caloriesBurned: estimatedCalories,
        exercisesCompletedCount: blocks.filter((b) => b.sets.some((s) => s.completed)).length,
        sets: completedSetsAll.map((r) => r.set),
      });
      await clearActiveWorkoutDraft();
      setIsResting(false);
      setSummaryOpen(true);
      showToast(saved.pending ? "Workout stored on device. Sync pending." : "Workout saved.", "success");
    } catch (err: any) {
      showToast(err?.message || "Could not save workout.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsRoutine = () => {
    if (blocks.length === 0) return;
    const existing = loadRoutines(isDemo, DEMO_ROUTINES);
    const created = {
      id: "rtn_" + Math.random().toString(36).substring(2, 9),
      name: workoutTitle.trim() || "Saved Routine",
      focus: Array.from(new Set(blocks.map((b) => b.exercise.category)))
        .slice(0, 3)
        .join(" · "),
      exerciseIds: blocks.map((b) => b.exercise.id),
      defaultSets: Math.max(1, blocks[0]?.sets.length || 3),
      createdAt: new Date().toISOString(),
    };
    saveRoutines(isDemo, [created, ...existing]);
    setSavedRoutineDone(true);
    showToast(`Saved "${created.name}" to your routines.`, "success");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] pb-24">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-20 bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/gym")}
            aria-label="Back to Gym"
            className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer shrink-0"
          >
            <ArrowLeft size={18} strokeWidth={1.5} />
          </button>
          <div className="min-w-0">
            <input
              aria-label="Workout title"
              value={workoutTitle}
              onChange={(e) => setWorkoutTitle(e.target.value)}
              className="bg-transparent text-sm sm:text-base font-semibold text-[var(--text-primary)] focus:outline-none border-b border-transparent focus:border-[var(--focus-ring)] truncate w-full max-w-[200px] sm:max-w-xs"
            />
            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] tabular">
              <span>{formatDuration(elapsedSeconds)}</span>
              <span>{completedSetsAll.length} sets</span>
              <span>
                {convertWeight(totalVolumeKg, units).toLocaleString()} {weightUnit}
              </span>
            </div>
          </div>
        </div>

        <Button variant="primary" size="md" loading={saving} onClick={handleFinishWorkout}>
          Finish
        </Button>
      </header>

      {/* Auto Rest Timer Bar */}
      {isResting && (
        <div
          aria-live="polite"
          className="sticky top-16 z-10 bg-[var(--bg-raised)] border-b border-[var(--accent)]/40 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm">
            <Timer size={16} strokeWidth={1.5} className="text-[var(--accent-text)]" />
            <span className="font-medium">Rest Timer</span>
            <span className="text-lg font-bold font-metric tabular text-[var(--accent-text)]">
              {formatDuration(restSecondsLeft)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRestSecondsLeft((s) => Math.max(5, s - 15))}>
              -15s
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setRestSecondsLeft((s) => s + 15)}>
              +15s
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setIsResting(false)}>
              Skip
            </Button>
          </div>
        </div>
      )}

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {blocks.length === 0 ? (
          <EmptyState
            icon={<Plus size={18} strokeWidth={1.5} />}
            title="Start adding exercises"
            description="Build your session on the fly from the 150+ exercise library."
            actionLabel="Add exercise"
            onAction={() => setAddExOpen(true)}
          />
        ) : (
          blocks.map((blk, blockIdx) => {
            const prevInfo = previousBestMap.get(blk.exercise.id);
            return (
              <section
                key={`${blk.exercise.id}-${blockIdx}`}
                className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[var(--border-default)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[var(--gym-text)] truncate">
                      {blk.exercise.name}
                    </h2>
                    <p className="text-xs text-[var(--text-tertiary)]">
                      {blk.exercise.category} · {blk.exercise.equipment} · Rest {blk.exercise.restSeconds || 90}s
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveExercise(blockIdx, -1)}
                      disabled={blockIdx === 0}
                      aria-label={`Move ${blk.exercise.name} up`}
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp size={14} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveExercise(blockIdx, 1)}
                      disabled={blockIdx === blocks.length - 1}
                      aria-label={`Move ${blk.exercise.name} down`}
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown size={14} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExercise(blockIdx)}
                      aria-label={`Remove ${blk.exercise.name}`}
                      className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <SetTools
                  exercise={blk.exercise}
                  all={allExercises}
                  rows={blk.sets}
                  last={prevInfo?.lastSets ?? []}
                  update={(sets) => setBlocks((old) => old.map((b, i) => (i === blockIdx ? { ...b, sets } : b)))}
                  replace={(exercise) =>
                    setBlocks((old) =>
                      old.map((b, i) =>
                        i === blockIdx ? { ...b, exercise, sets: b.sets.map((s) => ({ ...s, weightKg: 0 })) } : b
                      )
                    )
                  }
                />
                <div className="overflow-x-auto">
                  <table className="ft-sets w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[var(--border-default)] text-xs font-medium text-[var(--text-tertiary)]">
                        <th className="py-2 px-3 w-12">Set</th>
                        <th className="py-2 px-3">Previous</th>
                        <th className="py-2 px-3 w-24">{weightUnit}</th>
                        <th className="py-2 px-3 w-20">Reps</th>
                        <th className="py-2 px-3 w-24 text-right">Done</th>
                      </tr>
                    </thead>
                    <tbody>
                      {blk.sets.map((set, setIdx) => {
                        const prevSet = prevInfo?.lastSets[setIdx];
                        const pr = isSetPR(blk.exercise.id, set);
                        return (
                          <tr
                            key={set.setNumber}
                            className={`border-b border-[var(--border-default)] last:border-b-0 tabular ${
                              set.completed ? "bg-[var(--status-success-bg)]/40" : ""
                            }`}
                          >
                            <td className="py-2 px-3 text-sm font-semibold">{set.setNumber}</td>
                            <td className="py-2 px-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                              {prevSet ? `${convertWeight(prevSet.weightKg, units)} × ${prevSet.reps}` : "—"}
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                aria-label={`Set ${set.setNumber} weight in ${weightUnit}`}
                                value={convertWeight(set.weightKg, units)}
                                onChange={(e) =>
                                  updateSetField(blockIdx, setIdx, "weightKg", parseFloat(e.target.value))
                                }
                                className="w-20 h-9 px-2 rounded-[8px] bg-[var(--bg-base)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] tabular"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min="0"
                                aria-label={`Set ${set.setNumber} reps`}
                                value={set.reps}
                                onChange={(e) =>
                                  updateSetField(blockIdx, setIdx, "reps", parseInt(e.target.value, 10))
                                }
                                className="w-16 h-9 px-2 rounded-[8px] bg-[var(--bg-base)] border border-[var(--border-default)] text-sm text-[var(--text-primary)] tabular"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center justify-end gap-1.5">
                                {pr && <Badge variant="accent">PR</Badge>}
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={set.completed}
                                  aria-label={`Mark set ${set.setNumber} complete`}
                                  onClick={() => toggleSetCompleted(blockIdx, setIdx)}
                                  className={`w-9 h-9 rounded-[8px] border flex items-center justify-center cursor-pointer ${
                                    set.completed
                                      ? "bg-[var(--accent)] border-transparent text-[var(--accent-fg)]"
                                      : "bg-[var(--bg-base)] border-[var(--border-hover)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                                  }`}
                                >
                                  <Check size={16} strokeWidth={2} />
                                </button>
                                {blk.sets.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeSet(blockIdx, setIdx)}
                                    aria-label={`Delete set ${set.setNumber}`}
                                    className="w-7 h-9 rounded-[8px] flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--status-error)] cursor-pointer"
                                  >
                                    <Trash2 size={13} strokeWidth={1.5} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="px-4 py-2.5 border-t border-[var(--border-default)]">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => addSet(blockIdx)}
                    leftIcon={<Plus size={14} strokeWidth={1.5} />}
                  >
                    Add Set
                  </Button>
                </div>
              </section>
            );
          })
        )}

        <Button
          variant="secondary"
          size="lg"
          fullWidth
          onClick={() => setAddExOpen(true)}
          leftIcon={<Plus size={16} strokeWidth={1.5} />}
        >
          Add Exercise
        </Button>
      </main>

      {/* Add Exercise Modal */}
      <Sheet
        isOpen={addExOpen}
        onClose={() => setAddExOpen(false)}
        title="Add Exercise"
        subtitle={`${allExercises.length} exercises available`}
      >
        <div className="space-y-4">
          <Input
            label="Search library"
            placeholder="Type exercise, muscle, or equipment..."
            value={exSearch}
            onChange={(e) => setExSearch(e.target.value)}
            leftIcon={<Search size={15} strokeWidth={1.5} />}
          />
          <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-default)] border border-[var(--border-default)] rounded-[8px]">
            {allExercises
              .filter(
                (e) =>
                  !exSearch.trim() ||
                  e.name.toLowerCase().includes(exSearch.toLowerCase()) ||
                  e.category.toLowerCase().includes(exSearch.toLowerCase())
              )
              .slice(0, 50)
              .map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => addExerciseToWorkout(ex)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-[var(--bg-raised)] cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-medium">{ex.name}</div>
                    <div className="text-xs text-[var(--text-tertiary)]">
                      {ex.category} · {ex.equipment}
                    </div>
                  </div>
                  <Plus size={16} strokeWidth={1.5} className="text-[var(--accent-text)] shrink-0" />
                </button>
              ))}
          </div>
        </div>
      </Sheet>

      {/* Post-Workout Summary Modal */}
      <Sheet
        isOpen={summaryOpen}
        onClose={() => navigate("/gym")}
        title="Workout Complete"
        subtitle={workoutTitle}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)]">
              <div className="text-xs text-[var(--text-secondary)]">Duration</div>
              <div className="text-2xl font-bold font-metric tabular mt-1">{formatDuration(elapsedSeconds)}</div>
            </div>
            <div className="p-3 rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)]">
              <div className="text-xs text-[var(--text-secondary)]">Volume</div>
              <div className="text-2xl font-bold font-metric tabular text-[var(--gym-text)] mt-1">
                {convertWeight(totalVolumeKg, units).toLocaleString()} {weightUnit}
              </div>
            </div>
            <div className="p-3 rounded-[12px] bg-[var(--bg-base)] border border-[var(--border-default)]">
              <div className="text-xs text-[var(--text-secondary)]">New PRs</div>
              <div className="text-2xl font-bold font-metric tabular text-[var(--accent-text)] mt-1 flex items-center gap-1">
                <Award size={18} strokeWidth={1.5} />
                {prCount}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              variant="secondary"
              fullWidth
              disabled={savedRoutineDone || blocks.length === 0}
              onClick={handleSaveAsRoutine}
              leftIcon={<Save size={15} strokeWidth={1.5} />}
            >
              {savedRoutineDone ? "Saved to Routines" : "Save as Routine"}
            </Button>
            <Button variant="primary" fullWidth onClick={() => navigate("/gym")}>
              Done
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
};
