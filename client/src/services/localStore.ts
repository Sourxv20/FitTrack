import { scope, scoped } from "./api";
import { saveLibrary } from "./sync";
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
  options?: { shoe: string; routeName: string; work: number; rest: number; rounds: number; audio: boolean; privateRoute: boolean };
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
  if (key.startsWith("ft:demo:")) {
    sessionStorage.setItem(key, JSON.stringify(value));
    return;
  }
  try {
    const db = await openDb();
    setTimeout(() => db.close(), 0);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_DRAFTS, "readwrite");
      tx.objectStore(STORE_DRAFTS).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    if (key.endsWith(":photos")) throw new Error("Photo storage unavailable");
    try {
      localStorage.setItem(`fittrack_idb_${key}`, JSON.stringify(value));
    } catch {
      window.dispatchEvent(new Event("ft-storage-full"));
    }
  }
}

async function idbGet<T>(key: string): Promise<T | null> {
  if (key.startsWith("ft:demo:")) return JSON.parse(sessionStorage.getItem(key) || "null");
  try {
    const db = await openDb();
    setTimeout(() => db.close(), 0);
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
  if (key.startsWith("ft:demo:")) {
    sessionStorage.removeItem(key);
    return;
  }
  try {
    const db = await openDb();
    setTimeout(() => db.close(), 0);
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

export const saveActiveRunDraft = (draft: ActiveRunDraft) => idbSet(scoped("active_run"), draft);
export const loadActiveRunDraft = () => idbGet<ActiveRunDraft>(scoped("active_run"));
export const clearActiveRunDraft = () => idbRemove(scoped("active_run"));

export const saveActiveWorkoutDraft = (draft: ActiveWorkoutDraft) => idbSet(scoped("active_workout"), draft);
export const loadActiveWorkoutDraft = () => idbGet<ActiveWorkoutDraft>(scoped("active_workout"));
export const clearActiveWorkoutDraft = () => idbRemove(scoped("active_workout"));

function getStorage(isDemo: boolean): Storage {
  return isDemo ? sessionStorage : localStorage;
}

export function loadRoutines(isDemo: boolean, seed: SavedRoutine[]): SavedRoutine[] {
  const storage = getStorage(isDemo);
  try {
    const raw = storage.getItem(isDemo ? "ft_demo_routines" : scoped("ft_routines"));
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return isDemo ? seed : [];
}

export function saveRoutines(isDemo: boolean, routines: SavedRoutine[]): void {
  try {
    if (isDemo) sessionStorage.setItem("ft_demo_routines", JSON.stringify(routines));
    else saveLibrary("ft_routines", routines);
  } catch {
    // ignore
  }
}

export function loadCustomExercises(isDemo: boolean): Exercise[] {
  try {
    const raw = getStorage(isDemo).getItem(isDemo ? "ft_demo_custom_ex" : scoped("ft_custom_ex"));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomExercise(isDemo: boolean, ex: Exercise): Exercise[] {
  const list = [ex, ...loadCustomExercises(isDemo)];
  try {
    if (isDemo) sessionStorage.setItem("ft_demo_custom_ex", JSON.stringify(list));
    else saveLibrary("ft_custom_ex", list);
  } catch {
    // ignore
  }
  return list;
}

export function loadLocalWorkoutSessions(isDemo: boolean, seed: WorkoutSession[]): WorkoutSession[] {
  try {
    const key = isDemo ? "ft_demo_workouts" : scoped("ft_local_workouts");
    const raw = getStorage(isDemo).getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return isDemo ? seed : [];
}

export function saveLocalWorkoutSession(
  isDemo: boolean,
  session: WorkoutSession,
  seed: WorkoutSession[]
): WorkoutSession[] {
  const current = loadLocalWorkoutSessions(isDemo, seed);
  const updated = [session, ...current.filter((s) => s.id !== session.id)];
  try {
    const key = isDemo ? "ft_demo_workouts" : scoped("ft_local_workouts");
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
    const key = isDemo ? "ft_demo_measurements" : scoped("ft_measurements");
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
    if (isDemo) sessionStorage.setItem("ft_demo_measurements", JSON.stringify(updated));
    else saveLibrary("ft_measurements", updated);
  } catch {
    // ignore
  }
  return updated;
}

export function loadUserGoals(): UserGoals {
  try {
    const raw = (scope() === "demo" ? sessionStorage : localStorage).getItem(scoped("ft_user_goals"));
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    weeklyWorkoutsTarget: 4,
    weeklyRunKmTarget: 25,
    targetWeightKg: 72,
  };
}

export function saveUserGoals(goals: UserGoals): void {
  try {
    saveLibrary("ft_user_goals", goals);
  } catch {
    // ignore
  }
}

export type LocalPhoto = { id: string; date: string; src: string };
export const loadPhotos = () => idbGet<LocalPhoto[]>(scoped("photos"));
export const savePhotos = (items: LocalPhoto[]) => idbSet(scoped("photos"), items);
export async function clearDeviceData() {
  const prefix = scoped("");
  await Promise.all(["photos", "active_run", "active_workout"].map((k) => idbRemove(prefix + k)));
  for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
}
