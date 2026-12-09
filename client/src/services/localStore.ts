import { Exercise, RoutePoint, WorkoutSession, Run } from "../types";

export interface SavedRoutine {
  id: string;
  name: string;
  focus: string;
  exerciseIds: string[];
  defaultSets: number;
  createdAt: string;
}

export interface ActiveWorkoutDraft {
  planId: string;
  title: string;
  startedAt: number;
  elapsedSeconds: number;
  exercises: Array<{
    exercise: Exercise;
    sets: Array<{
      setNumber: number;
      weightKg: number;
      reps: number;
      completed: boolean;
    }>;
  }>;
  updatedAt: number;
}

export interface ActiveRunDraft {
  runType: "easy" | "tempo" | "intervals" | "long";
  goalKm: number | null;
  startedAt: number;
  elapsedSeconds: number;
  distanceKm: number;
  routePoints: RoutePoint[];
  isSimulating: boolean;
  updatedAt: number;
}

export interface BodyMeasurementEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  waistCm?: number;
  chestCm?: number;
}

export interface UserGoals {
  weeklyWorkoutsTarget: number;
  weeklyRunKmTarget: number;
  targetWeightKg: number;
}

const DB_NAME = "fittrack_local_db";
const DB_VERSION = 1;
const STORE_DRAFTS = "drafts";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`fittrack_idb_${key}`, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    const res = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readonly");
      const req = tx.objectStore(STORE_DRAFTS).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
    if (res) return res;
  } catch {
    // fallback to localStorage
  }
  try {
    const raw = localStorage.getItem(`fittrack_idb_${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function idbRemove(key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(`fittrack_idb_${key}`);
  } catch {
    // ignore
  }
}

export const saveActiveRunDraft = (draft: ActiveRunDraft) => idbSet("active_run", draft);
export const loadActiveRunDraft = () => idbGet<ActiveRunDraft>("active_run");
export const clearActiveRunDraft = () => idbRemove("active_run");

export const saveActiveWorkoutDraft = (draft: ActiveWorkoutDraft) => idbSet("active_workout", draft);
export const loadActiveWorkoutDraft = () => idbGet<ActiveWorkoutDraft>("active_workout");
export const clearActiveWorkoutDraft = () => idbRemove("active_workout");

function getStorage(isDemo: boolean): Storage {
  return isDemo ? sessionStorage : localStorage;
}

export function loadRoutines(isDemo: boolean, seed: SavedRoutine[]): SavedRoutine[] {
  const storage = getStorage(isDemo);
  try {
    const raw = storage.getItem(isDemo ? "ft_demo_routines" : "ft_routines");
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return seed;
}

export function saveRoutines(isDemo: boolean, routines: SavedRoutine[]): void {
  try {
    getStorage(isDemo).setItem(isDemo ? "ft_demo_routines" : "ft_routines", JSON.stringify(routines));
  } catch {
    // ignore
  }
}

export function loadCustomExercises(isDemo: boolean): Exercise[] {
  try {
    const raw = getStorage(isDemo).getItem(isDemo ? "ft_demo_custom_ex" : "ft_custom_ex");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomExercise(isDemo: boolean, ex: Exercise): Exercise[] {
  const list = [ex, ...loadCustomExercises(isDemo)];
  try {
    getStorage(isDemo).setItem(isDemo ? "ft_demo_custom_ex" : "ft_custom_ex", JSON.stringify(list));
  } catch {
    // ignore
  }
  return list;
}

export function loadLocalWorkoutSessions(isDemo: boolean, seed: WorkoutSession[]): WorkoutSession[] {
  try {
    const key = isDemo ? "ft_demo_workouts" : "ft_local_workouts";
    const raw = getStorage(isDemo).getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return isDemo ? seed : [];
}

export function saveLocalWorkoutSession(isDemo: boolean, session: WorkoutSession, seed: WorkoutSession[]): WorkoutSession[] {
  const current = loadLocalWorkoutSessions(isDemo, seed);
  const updated = [session, ...current.filter((s) => s.id !== session.id)];
  try {
    const key = isDemo ? "ft_demo_workouts" : "ft_local_workouts";
    getStorage(isDemo).setItem(key, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function loadDemoRuns(seed: Run[]): Run[] {
  try {
    const raw = sessionStorage.getItem("ft_demo_runs");
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return seed;
}

export function saveDemoRun(run: Run, seed: Run[]): Run[] {
  const current = loadDemoRuns(seed);
  const updated = [run, ...current];
  try {
    sessionStorage.setItem("ft_demo_runs", JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function loadBodyMeasurements(isDemo: boolean, seed: BodyMeasurementEntry[]): BodyMeasurementEntry[] {
  try {
    const key = isDemo ? "ft_demo_measurements" : "ft_measurements";
    const raw = getStorage(isDemo).getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return isDemo ? seed : [];
}

export function saveBodyMeasurement(
  isDemo: boolean,
  entry: BodyMeasurementEntry,
  seed: BodyMeasurementEntry[]
): BodyMeasurementEntry[] {
  const current = loadBodyMeasurements(isDemo, seed);
  const updated = [...current.filter((e) => e.date !== entry.date), entry].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  try {
    const key = isDemo ? "ft_demo_measurements" : "ft_measurements";
    getStorage(isDemo).setItem(key, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function loadUserGoals(): UserGoals {
  try {
    const raw = localStorage.getItem("ft_user_goals");
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    weeklyWorkoutsTarget: 4,
    weeklyRunKmTarget: 25,
    targetWeightKg: 72
  };
}

export function saveUserGoals(goals: UserGoals): void {
  try {
    localStorage.setItem("ft_user_goals", JSON.stringify(goals));
  } catch {
    // ignore
  }
}
