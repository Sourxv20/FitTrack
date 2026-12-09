import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Dumbbell,
  Play,
  Plus,
  Search,
  Trash2,
  Clock,
  ChevronRight,
  RotateCcw
} from "lucide-react";
import { exerciseService, workoutService } from "../../services/workoutService";
import { Exercise, WorkoutPlan, WorkoutSession } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useUnits } from "../../context/UnitsContext";
import { useToast } from "../../context/ToastContext";
import { DEMO_ROUTINES } from "../../data/demoSeed";
import {
  ActiveWorkoutDraft,
  SavedRoutine,
  clearActiveWorkoutDraft,
  loadActiveWorkoutDraft,
  loadRoutines,
  saveCustomExercise,
  saveRoutines
} from "../../services/localStore";
import { calculateVolume, computeTopSetSummary, convertWeight } from "../../utils/metrics";
import {
  Button,
  Input,
  Select,
  Tabs,
  SegmentedControl,
  Badge,
  Sheet,
  SkeletonCard,
  EmptyState,
  ErrorState,
  ListRow
} from "../../components/ui";

export const Gym: React.FC = () => {
  const { isDemo } = useAuth();
  const { units, setUnits, weightUnit } = useUnits();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<"routines" | "library" | "history">("routines");
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [routines, setRoutines] = useState<SavedRoutine[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [draft, setDraft] = useState<ActiveWorkoutDraft | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("All");
  const [equipmentFilter, setEquipmentFilter] = useState("All");
  const [historyQuery, setHistoryQuery] = useState("");

  // Create Routine Modal
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState("");
  const [newRoutineFocus, setNewRoutineFocus] = useState("");
  const [selectedExIds, setSelectedExIds] = useState<string[]>([]);
  const [routineExSearch, setRoutineExSearch] = useState("");

  // Custom Exercise Modal
  const [customExModalOpen, setCustomExModalOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState("Chest");
  const [customMuscle, setCustomMuscle] = useState("");
  const [customEquipment, setCustomEquipment] = useState("Dumbbell");
  const [customNotes, setCustomNotes] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansData, exData, histData, activeDraft] = await Promise.all([
        workoutService.getPlans(),
        exerciseService.getExercises(),
        workoutService.getHistory(),
        loadActiveWorkoutDraft()
      ]);
      setPlans(plansData);
      setExercises(exData);
      setHistory(Array.isArray(histData) ? histData : []);
      setDraft(activeDraft);
      setRoutines(loadRoutines(isDemo, isDemo ? DEMO_ROUTINES : []));
    } catch (err: any) {
      setError(err?.message || "Could not load gym data.");
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscleFilter !== "All" && ex.category.toLowerCase() !== muscleFilter.toLowerCase()) return false;
      if (equipmentFilter !== "All" && !ex.equipment.toLowerCase().includes(equipmentFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q)
      );
    });
  }, [exercises, muscleFilter, equipmentFilter, searchQuery]);

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.sets || []).some((set) => (set.exercise?.name || "").toLowerCase().includes(q))
    );
  }, [history, historyQuery]);

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutineName.trim() || selectedExIds.length === 0) {
      showToast("Enter a routine name and select at least one exercise.", "error");
      return;
    }
    const created: SavedRoutine = {
      id: "rtn_" + Math.random().toString(36).substring(2, 9),
      name: newRoutineName.trim(),
      focus: newRoutineFocus.trim() || "Custom Split",
      exerciseIds: selectedExIds,
      defaultSets: 3,
      createdAt: new Date().toISOString()
    };
    const next = [created, ...routines];
    setRoutines(next);
    saveRoutines(isDemo, next);
    setRoutineModalOpen(false);
    setNewRoutineName("");
    setNewRoutineFocus("");
    setSelectedExIds([]);
    showToast(`Saved routine "${created.name}".`, "success");
  };

  const handleDeleteRoutine = (id: string) => {
    const next = routines.filter((r) => r.id !== id);
    setRoutines(next);
    saveRoutines(isDemo, next);
    showToast("Routine deleted.", "info");
  };

  const handleCreateCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (customName.trim().length < 2) {
      showToast("Exercise name must be at least 2 characters.", "error");
      return;
    }
    const created: Exercise = {
      id: "custom-" + customName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36),
      name: customName.trim(),
      category: customCategory,
      muscleGroup: customMuscle.trim() || customCategory,
      equipment: customEquipment,
      difficulty: "Intermediate",
      description: customNotes.trim() || `Custom ${customEquipment.toLowerCase()} movement targeting ${customCategory}.`,
      instructions: [customNotes.trim() || "Perform with controlled tempo through full range of motion."],
      sets: 3,
      reps: "8-12",
      restSeconds: 90,
      muscles: [customMuscle.trim() || customCategory]
    };
    saveCustomExercise(isDemo, created);
    setExercises((prev) => [created, ...prev]);
    setCustomExModalOpen(false);
    setCustomName("");
    setCustomMuscle("");
    setCustomNotes("");
    showToast(`Added "${created.name}" to library.`, "success");
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonCard className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--gym-text)] uppercase tracking-wider">Gym</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">Workouts & Exercises</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Launch an empty workout, run a saved routine, or browse {exercises.length} movements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <SegmentedControl
            ariaLabel="Weight unit"
            value={units}
            onChange={setUnits}
            options={[
              { value: "metric", label: "kg" },
              { value: "imperial", label: "lb" }
            ]}
          />
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate("/gym/workout/empty")}
            leftIcon={<Plus size={16} strokeWidth={1.5} />}
          >
            Start empty workout
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadAll} />}

      {/* Crash-safe In-Progress Resume Banner */}
      {draft && (
        <div className="bg-[var(--bg-surface)] border border-[var(--accent)]/40 rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--accent-muted)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
              <RotateCcw size={16} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm font-semibold">Unfinished workout found: {draft.title}</p>
              <p className="text-xs text-[var(--text-secondary)] tabular">
                {draft.exercises.length} exercises · {Math.floor(draft.elapsedSeconds / 60)}m elapsed
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await clearActiveWorkoutDraft();
                setDraft(null);
              }}
            >
              Discard
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`/gym/workout/${draft.planId}?resume=1`)}
            >
              Resume workout
            </Button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <Tabs
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          { id: "routines", label: "Routines & Splits", count: routines.length + plans.filter((p) => p.type !== "Rest").length },
          { id: "library", label: "Exercise Library", count: exercises.length },
          { id: "history", label: "History", count: history.length }
        ]}
      />

      {/* TAB 1: ROUTINES & SPLITS */}
      {activeTab === "routines" && (
        <div className="space-y-8">
          {/* Saved Routines */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">My Routines</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRoutineModalOpen(true)}
                leftIcon={<Plus size={14} strokeWidth={1.5} />}
              >
                New routine
              </Button>
            </div>

            {routines.length === 0 ? (
              <EmptyState
                icon={<Dumbbell size={18} strokeWidth={1.5} />}
                title="No custom routines yet"
                description="Save your favorite exercises as a template or start an empty workout and save it when finished."
                actionLabel="Create routine"
                onAction={() => setRoutineModalOpen(true)}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {routines.map((rtn) => (
                  <div
                    key={rtn.id}
                    className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold">{rtn.name}</h3>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoutine(rtn.id)}
                          aria-label={`Delete routine ${rtn.name}`}
                          className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer shrink-0"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{rtn.focus}</p>
                      <p className="text-xs text-[var(--text-tertiary)] tabular pt-1">
                        {rtn.exerciseIds.length} exercises · {rtn.defaultSets} sets default
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={() => navigate(`/gym/workout/routine-${rtn.id}`)}
                      leftIcon={<Play size={14} strokeWidth={1.5} />}
                    >
                      Start routine
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Built-in Weekly Split Templates */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold">Weekly Split Templates</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Badge variant={plan.type === "Rest" ? "default" : "gym"}>{plan.dayOfWeek}</Badge>
                      <span className="text-xs text-[var(--text-tertiary)] flex items-center gap-1 tabular">
                        <Clock size={12} strokeWidth={1.5} />
                        {plan.duration}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold pt-1">{plan.title}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">{plan.focus}</p>
                    {plan.exercises.length > 0 && (
                      <p className="text-xs text-[var(--text-tertiary)] truncate">
                        {plan.exercises.map((pe) => pe.exercise.name).join(" · ")}
                      </p>
                    )}
                  </div>

                  {plan.type !== "Rest" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      onClick={() => navigate(`/gym/workout/${plan.id}`)}
                      leftIcon={<Play size={14} strokeWidth={1.5} />}
                    >
                      Start {plan.title}
                    </Button>
                  ) : (
                    <span className="text-xs text-[var(--text-tertiary)] font-medium">Active recovery day</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: EXERCISE LIBRARY (150+) */}
      {activeTab === "library" && (
        <div className="space-y-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div className="md:col-span-2">
              <Input
                label="Search exercises"
                placeholder="Search bench, squat, cable, barbell..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search size={15} strokeWidth={1.5} />}
              />
            </div>
            <Select
              label="Muscle group"
              value={muscleFilter}
              onChange={(e) => setMuscleFilter(e.target.value)}
              options={[
                { value: "All", label: "All muscles" },
                { value: "Chest", label: "Chest" },
                { value: "Back", label: "Back" },
                { value: "Shoulders", label: "Shoulders" },
                { value: "Biceps", label: "Biceps" },
                { value: "Triceps", label: "Triceps" },
                { value: "Legs", label: "Legs" },
                { value: "Core", label: "Core" }
              ]}
            />
            <Select
              label="Equipment"
              value={equipmentFilter}
              onChange={(e) => setEquipmentFilter(e.target.value)}
              options={[
                { value: "All", label: "All equipment" },
                { value: "Barbell", label: "Barbell" },
                { value: "Dumbbell", label: "Dumbbell" },
                { value: "Cable", label: "Cable" },
                { value: "Machine", label: "Machine" },
                { value: "Bodyweight", label: "Bodyweight" },
                { value: "Other", label: "Kettlebell / Sled / Plate" }
              ]}
            />
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--text-secondary)] tabular">
              Showing {filteredExercises.length} of {exercises.length} exercises
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCustomExModalOpen(true)}
              leftIcon={<Plus size={14} strokeWidth={1.5} />}
            >
              Custom exercise
            </Button>
          </div>

          {filteredExercises.length === 0 ? (
            <EmptyState
              icon={<Search size={18} strokeWidth={1.5} />}
              title="No matching exercises"
              description="Clear a filter or create your own custom movement."
              actionLabel="Reset filters"
              onAction={() => {
                setSearchQuery("");
                setMuscleFilter("All");
                setEquipmentFilter("All");
              }}
            />
          ) : (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] overflow-hidden">
              {filteredExercises.map((ex) => (
                <div
                  key={ex.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-4 border-b border-[var(--border-default)] last:border-b-0 hover:bg-[var(--bg-raised)]/50"
                >
                  <Link to={`/gym/exercise/${ex.id}`} className="min-w-0 flex-1 group">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                        {ex.name}
                      </span>
                      <Badge variant="gym">{ex.category}</Badge>
                      <Badge>{ex.equipment}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-1">
                      {ex.muscleGroup} · {ex.description}
                    </p>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/gym/exercise/${ex.id}`}
                      className="inline-flex items-center gap-1 h-9 px-3 rounded-[8px] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                    >
                      History & 1RM
                      <ChevronRight size={14} strokeWidth={1.5} />
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/gym/workout/custom?exerciseId=${ex.id}`)}
                    >
                      Train
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HISTORY */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="max-w-sm">
            <Input
              label="Filter workout history"
              placeholder="Search workout title or exercise..."
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              leftIcon={<Search size={15} strokeWidth={1.5} />}
            />
          </div>

          {filteredHistory.length === 0 ? (
            <EmptyState
              icon={<Dumbbell size={18} strokeWidth={1.5} />}
              title="No workout sessions recorded"
              description="Finish a workout session to review volume, top sets, and personal records here."
              actionLabel="Start empty workout"
              onAction={() => navigate("/gym/workout/empty")}
            />
          ) : (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[12px] overflow-hidden">
              {filteredHistory.map((session) => {
                const volKg = calculateVolume(session.sets || []);
                return (
                  <ListRow
                    key={session.id}
                    leading={
                      <div className="w-10 h-10 rounded-[8px] bg-[var(--gym-muted)] text-[var(--gym-text)] flex items-center justify-center">
                        <Dumbbell size={18} strokeWidth={1.5} />
                      </div>
                    }
                    title={session.title}
                    subtitle={`${new Date(session.startedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    })} · ${(session.sets || []).length} sets · ${computeTopSetSummary(session.sets || [])}`}
                    trailing={
                      <div className="text-right tabular">
                        <div className="text-sm font-semibold text-[var(--gym-text)]">
                          {convertWeight(volKg, units).toLocaleString()} {weightUnit}
                        </div>
                        <div className="text-xs text-[var(--text-tertiary)]">
                          {Math.round(session.durationSeconds / 60)} min
                        </div>
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create Routine Modal */}
      <Sheet
        isOpen={routineModalOpen}
        onClose={() => setRoutineModalOpen(false)}
        title="Create Workout Routine"
        subtitle="Select exercises to save as a reusable template"
      >
        <form onSubmit={handleSaveRoutine} className="space-y-4">
          <Input
            label="Routine Name"
            placeholder="e.g. Upper Hypertrophy"
            value={newRoutineName}
            onChange={(e) => setNewRoutineName(e.target.value)}
            required
          />
          <Input
            label="Target Focus"
            placeholder="e.g. Chest · Back · Arms"
            value={newRoutineFocus}
            onChange={(e) => setNewRoutineFocus(e.target.value)}
          />
          <div className="space-y-2">
            <Input
              label={`Select Exercises (${selectedExIds.length} chosen)`}
              placeholder="Filter exercises..."
              value={routineExSearch}
              onChange={(e) => setRoutineExSearch(e.target.value)}
            />
            <div className="max-h-56 overflow-y-auto border border-[var(--border-default)] rounded-[8px] divide-y divide-[var(--border-default)]">
              {exercises
                .filter((e) => e.name.toLowerCase().includes(routineExSearch.toLowerCase()))
                .slice(0, 40)
                .map((ex) => {
                  const checked = selectedExIds.includes(ex.id);
                  return (
                    <label
                      key={ex.id}
                      className="flex items-center justify-between px-3 py-2 text-xs hover:bg-[var(--bg-raised)] cursor-pointer"
                    >
                      <span>
                        <strong className="font-medium text-[var(--text-primary)]">{ex.name}</strong>
                        <span className="text-[var(--text-tertiary)] ml-2">{ex.category}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedExIds((prev) =>
                            checked ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
                          )
                        }
                        className="accent-[var(--accent)]"
                      />
                    </label>
                  );
                })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setRoutineModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Routine</Button>
          </div>
        </form>
      </Sheet>

      {/* Custom Exercise Modal */}
      <Sheet
        isOpen={customExModalOpen}
        onClose={() => setCustomExModalOpen(false)}
        title="Add Custom Exercise"
        subtitle="Available immediately in your workout logger"
      >
        <form onSubmit={handleCreateCustomExercise} className="space-y-4">
          <Input
            label="Exercise Name"
            placeholder="e.g. Chest-Supported Machine Row"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              options={[
                { value: "Chest", label: "Chest" },
                { value: "Back", label: "Back" },
                { value: "Shoulders", label: "Shoulders" },
                { value: "Biceps", label: "Biceps" },
                { value: "Triceps", label: "Triceps" },
                { value: "Legs", label: "Legs" },
                { value: "Core", label: "Core" }
              ]}
            />
            <Select
              label="Equipment"
              value={customEquipment}
              onChange={(e) => setCustomEquipment(e.target.value)}
              options={[
                { value: "Barbell", label: "Barbell" },
                { value: "Dumbbell", label: "Dumbbell" },
                { value: "Cable", label: "Cable" },
                { value: "Machine", label: "Machine" },
                { value: "Bodyweight", label: "Bodyweight" },
                { value: "Other", label: "Other" }
              ]}
            />
          </div>
          <Input
            label="Primary Muscle Group"
            placeholder="e.g. Upper Pectorals"
            value={customMuscle}
            onChange={(e) => setCustomMuscle(e.target.value)}
          />
          <Input
            label="Form Cue / Notes"
            placeholder="Optional setup or tempo cue"
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCustomExModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Exercise</Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
};
