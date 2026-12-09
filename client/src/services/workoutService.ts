import { api, API_BASE_URL } from "./api";
import { defaultWorkoutPlans } from "../data/defaultGymData";
import { FULL_EXERCISE_CATALOG } from "../data/exerciseCatalog";
import {
  DEMO_WORKOUTS,
  DEMO_RUNS,
  DEMO_YOYO_TESTS,
  DEMO_USER
} from "../data/demoSeed";
import {
  loadCustomExercises,
  loadDemoRuns,
  loadLocalWorkoutSessions,
  saveDemoRun,
  saveLocalWorkoutSession
} from "./localStore";
import {
  Exercise,
  WorkoutPlan,
  WorkoutSession,
  WorkoutSet,
  Run,
  RoutePoint,
  DashboardData,
  ProgressSummary,
  AnalyticsDataPoint,
  UserSettings,
  Profile,
  YoYoTest
} from "../types";
import { calculateVolume } from "../utils/metrics";

const isDemoMode = (): boolean => sessionStorage.getItem("fittrack_demo_session") === "1";

const LOCAL_RUNS_KEY = "fittrack_saved_runs";
const LOCAL_YOYO_KEY = "fittrack_saved_yoyo_tests";

function getLocalRuns(): Run[] {
  if (isDemoMode()) return loadDemoRuns(DEMO_RUNS);
  try {
    const raw = localStorage.getItem(LOCAL_RUNS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalRuns(runs: Run[]) {
  if (isDemoMode()) {
    sessionStorage.setItem("ft_demo_runs", JSON.stringify(runs));
    return;
  }
  try {
    localStorage.setItem(LOCAL_RUNS_KEY, JSON.stringify(runs));
  } catch {
    // ignore
  }
}

export const exerciseService = {
  getExercises: async (params?: { category?: string; difficulty?: string; equipment?: string; search?: string }) => {
    const custom = loadCustomExercises(isDemoMode());
    let merged: Exercise[] = [...custom, ...FULL_EXERCISE_CATALOG];

    if (!isDemoMode()) {
      try {
        const res = await api.get<{ success: boolean; count: number; data: Exercise[] }>("/exercises");
        if (res && Array.isArray(res.data) && res.data.length > 0) {
          const map = new Map<string, Exercise>();
          for (const ex of FULL_EXERCISE_CATALOG) map.set(ex.id, ex);
          for (const ex of res.data) map.set(ex.id, ex);
          for (const ex of custom) map.set(ex.id, ex);
          merged = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
        }
      } catch {
        // Use local catalog
      }
    }

    return merged.filter((ex) => {
      if (params?.category && params.category !== "All" && ex.category.toLowerCase() !== params.category.toLowerCase()) {
        return false;
      }
      if (params?.difficulty && params.difficulty !== "All" && ex.difficulty.toLowerCase() !== params.difficulty.toLowerCase()) {
        return false;
      }
      if (params?.equipment && params.equipment !== "All" && ex.equipment.toLowerCase() !== params.equipment.toLowerCase()) {
        return false;
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        return (
          ex.name.toLowerCase().includes(q) ||
          ex.muscleGroup.toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q)
        );
      }
      return true;
    });
  },

  getExerciseById: async (id: string): Promise<Exercise> => {
    const all = await exerciseService.getExercises();
    const found = all.find((e) => e.id === id);
    if (found) return found;
    throw new Error("Exercise not found");
  }
};

export const workoutService = {
  getPlans: async (): Promise<WorkoutPlan[]> => {
    if (!isDemoMode()) {
      try {
        const res = await api.get<{ success: boolean; data: WorkoutPlan[] }>("/workouts/plans");
        if (res && Array.isArray(res.data) && res.data.length > 0) {
          return res.data;
        }
      } catch {
        // Fallback to local plans
      }
    }
    return defaultWorkoutPlans;
  },

  getTodayPlan: async (): Promise<WorkoutPlan> => {
    const plans = await workoutService.getPlans();
    const daysMap = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const todayId = daysMap[new Date().getDay()];
    return plans.find((p) => p.id === todayId) || plans[0];
  },

  saveSession: async (sessionData: {
    workoutPlanId?: string | null;
    title: string;
    durationSeconds: number;
    caloriesBurned: number;
    exercisesCompletedCount: number;
    notes?: string | null;
    sets: WorkoutSet[];
  }): Promise<WorkoutSession> => {
    const localSession: WorkoutSession = {
      id: "ws_" + Math.random().toString(36).substring(2, 10),
      userId: isDemoMode() ? DEMO_USER.id : "usr_active",
      workoutPlanId: sessionData.workoutPlanId || null,
      title: sessionData.title,
      startedAt: new Date(Date.now() - sessionData.durationSeconds * 1000).toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: sessionData.durationSeconds,
      caloriesBurned: sessionData.caloriesBurned,
      exercisesCompletedCount: sessionData.exercisesCompletedCount,
      notes: sessionData.notes || null,
      sets: sessionData.sets
    };

    if (isDemoMode()) {
      saveLocalWorkoutSession(true, localSession, DEMO_WORKOUTS);
      return localSession;
    }

    try {
      const res = await api.post<{ success: boolean; message: string; data: WorkoutSession }>(
        "/workouts/sessions",
        sessionData
      );
      if (res?.data) {
        saveLocalWorkoutSession(false, res.data, []);
        return res.data;
      }
    } catch {
      // Offline fallback: store locally so session isn't lost
    }

    saveLocalWorkoutSession(false, localSession, []);
    return localSession;
  },

  getHistory: async (): Promise<WorkoutSession[]> => {
    if (isDemoMode()) {
      return loadLocalWorkoutSessions(true, DEMO_WORKOUTS);
    }
    try {
      const res = await api.get<{ success: boolean; count: number; data: WorkoutSession[] }>("/workouts/history");
      if (res && Array.isArray(res.data)) {
        return res.data;
      }
    } catch {
      // Fallback to local
    }
    return loadLocalWorkoutSessions(false, []);
  },

  getSessionById: async (id: string): Promise<WorkoutSession> => {
    const history = await workoutService.getHistory();
    const found = history.find((s) => s.id === id);
    if (found) return found;
    const res = await api.get<{ success: boolean; data: WorkoutSession }>(`/workouts/sessions/${id}`);
    return res.data;
  }
};

export const runService = {
  saveRun: async (runData: {
    durationSeconds: number;
    distanceKm: number;
    avgPace: string;
    caloriesBurned: number;
    notes?: string | null;
    routePoints: RoutePoint[];
  }): Promise<{ success: boolean; message: string; data: Run }> => {
    const newRun: Run = {
      id: "run_" + Math.random().toString(36).substring(2, 9),
      userId: isDemoMode() ? DEMO_USER.id : "usr_athlete",
      startedAt: new Date(Date.now() - runData.durationSeconds * 1000).toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: runData.durationSeconds,
      distanceKm: runData.distanceKm,
      avgPace: runData.avgPace,
      caloriesBurned: runData.caloriesBurned,
      notes: runData.notes || "Outdoor run.",
      routePoints: runData.routePoints
    };

    if (isDemoMode()) {
      saveDemoRun(newRun, DEMO_RUNS);
      return { success: true, message: "Run saved to demo session.", data: newRun };
    }

    try {
      const res = await api.post<any>("/runs", runData);
      if (res && res.data) {
        const saved = res.data.data || res.data;
        const currentRuns = getLocalRuns();
        saveLocalRuns([saved, ...currentRuns.filter((r) => r.id !== saved.id)]);
        return { success: true, message: "Run saved successfully.", data: saved };
      }
    } catch {
      // Offline fallback
    }

    const currentRuns = getLocalRuns();
    saveLocalRuns([newRun, ...currentRuns]);
    return {
      success: true,
      message: "Run saved locally.",
      data: newRun
    };
  },

  getRuns: async (): Promise<Run[]> => {
    if (isDemoMode()) {
      return loadDemoRuns(DEMO_RUNS);
    }
    try {
      const res = await api.get<any>("/runs");
      if (res) {
        const list = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : null;
        if (list) {
          saveLocalRuns(list);
          return list;
        }
      }
    } catch {
      // Fallback
    }
    return getLocalRuns();
  },

  getRunById: async (id: string): Promise<Run> => {
    if (!isDemoMode()) {
      try {
        const res = await api.get<any>(`/runs/${id}`);
        if (res && res.data) {
          return res.data.data || res.data;
        }
      } catch {
        // ignore
      }
    }
    const current = getLocalRuns();
    const found = current.find((r) => r.id === id);
    if (found) return found;
    return DEMO_RUNS[0];
  },

  deleteRun: async (id: string) => {
    if (!isDemoMode()) {
      try {
        await api.delete<{ success: boolean; message: string }>(`/runs/${id}`);
      } catch {
        // ignore
      }
    }
    const current = getLocalRuns();
    saveLocalRuns(current.filter((r) => r.id !== id));
    return { success: true, message: "Run deleted." };
  }
};

function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const uniqueDays = new Set(dates.map((d) => d.slice(0, 10)));
  let streak = 0;
  const cursor = new Date();
  const todayIso = cursor.toISOString().slice(0, 10);
  if (!uniqueDays.has(todayIso)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const progressService = {
  getSummary: async (): Promise<ProgressSummary> => {
    if (!isDemoMode()) {
      try {
        const res = await api.get<{ success: boolean; data: ProgressSummary }>("/progress/summary");
        if (res?.data) return res.data;
      } catch {
        // Fallback computed from local data
      }
    }

    const [workouts, runs, yoyoTests] = await Promise.all([
      workoutService.getHistory(),
      runService.getRuns(),
      yoyoService.getTests()
    ]);

    const totalCalories =
      workouts.reduce((s, w) => s + w.caloriesBurned, 0) +
      runs.reduce((s, r) => s + r.caloriesBurned, 0) +
      yoyoTests.reduce((s, y) => s + y.calories, 0);

    const totalDistanceKm = Math.round(runs.reduce((s, r) => s + r.distanceKm, 0) * 100) / 100;
    const totalActiveMinutes = Math.round(
      (workouts.reduce((s, w) => s + w.durationSeconds, 0) +
        runs.reduce((s, r) => s + r.durationSeconds, 0) +
        yoyoTests.reduce((s, y) => s + y.duration, 0)) /
        60
    );

    const allDates = [
      ...workouts.map((w) => w.startedAt),
      ...runs.map((r) => r.startedAt),
      ...yoyoTests.map((y) => y.completedAt)
    ];

    const sortedYoyo = [...yoyoTests].sort((a, b) => b.distance - a.distance);
    const best = sortedYoyo[0] || null;
    const latest = yoyoTests[0] || null;

    return {
      totalWorkouts: workouts.length,
      totalRuns: runs.length,
      totalYoYoTests: yoyoTests.length,
      totalCalories,
      totalDistanceKm,
      totalActiveMinutes,
      currentStreak: computeStreak(allDates),
      yoyo: {
        bestLevel: best ? `Level ${best.finalLevel}.${best.finalShuttle}` : null,
        bestDistance: best ? best.distance : null,
        latestTest: latest,
        chartData: [...yoyoTests].reverse().map((t, i) => ({
          testNumber: i + 1,
          name: `Test ${i + 1}`,
          level: `Level ${t.finalLevel}.${t.finalShuttle}`,
          distance: t.distance,
          speed: t.finalSpeed,
          date: t.completedAt.slice(0, 10)
        })),
        history: yoyoTests
      }
    };
  },

  getAnalytics: async (timeframe: "7d" | "30d" | "90d" | "1y" | "all" = "30d"): Promise<AnalyticsDataPoint[]> => {
    if (!isDemoMode() && (timeframe === "7d" || timeframe === "30d" || timeframe === "90d")) {
      try {
        const res = await api.get<{ success: boolean; timeframe: string; data: AnalyticsDataPoint[] }>(
          `/progress/analytics?timeframe=${timeframe}`
        );
        if (res?.data) return res.data;
      } catch {
        // Fallback computed locally
      }
    }

    const [workouts, runs] = await Promise.all([workoutService.getHistory(), runService.getRuns()]);
    const daysCount =
      timeframe === "7d" ? 7 : timeframe === "30d" ? 30 : timeframe === "90d" ? 90 : timeframe === "1y" ? 365 : 180;

    const points: AnalyticsDataPoint[] = [];
    const today = new Date();
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const dayWorkouts = workouts.filter((w) => w.startedAt.slice(0, 10) === iso);
      const dayRuns = runs.filter((r) => r.startedAt.slice(0, 10) === iso);

      const workoutCalories = dayWorkouts.reduce((s, w) => s + w.caloriesBurned, 0);
      const runningCalories = dayRuns.reduce((s, r) => s + r.caloriesBurned, 0);
      const distanceKm = Math.round(dayRuns.reduce((s, r) => s + r.distanceKm, 0) * 100) / 100;
      const workoutMinutes = Math.round(dayWorkouts.reduce((s, w) => s + w.durationSeconds, 0) / 60);

      points.push({
        date: iso,
        displayDate: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        workoutMinutes,
        runDistance: distanceKm,
        calories: workoutCalories + runningCalories,
        workoutsCount: dayWorkouts.length,
        runsCount: dayRuns.length
      });
    }
    return points;
  }
};

export const dashboardService = {
  getDashboard: async (): Promise<DashboardData> => {
    if (!isDemoMode()) {
      try {
        const res = await api.get<any>("/dashboard");
        if (res && res.data) {
          if (res.data.stats) return res.data as DashboardData;
          if (res.data.data && res.data.data.stats) return res.data.data as DashboardData;
        }
      } catch {
        // Fallback computed from local/cached sessions
      }
    }

    const [workouts, runs, todayPlan, yoyoTests] = await Promise.all([
      workoutService.getHistory(),
      runService.getRuns(),
      workoutService.getTodayPlan(),
      yoyoService.getTests()
    ]);

    const todayIso = new Date().toISOString().slice(0, 10);
    const todayCalories =
      workouts.filter((w) => w.startedAt.slice(0, 10) === todayIso).reduce((s, w) => s + w.caloriesBurned, 0) +
      runs.filter((r) => r.startedAt.slice(0, 10) === todayIso).reduce((s, r) => s + r.caloriesBurned, 0);

    const totalRunningDistance = Math.round(runs.reduce((s, r) => s + r.distanceKm, 0) * 100) / 100;
    const allDates = [...workouts.map((w) => w.startedAt), ...runs.map((r) => r.startedAt)];

    const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMon = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMon);

    const weeklyBreakdown = dayLabels.map((label, idx) => {
      const dt = new Date(monday);
      dt.setDate(monday.getDate() + idx);
      const iso = dt.toISOString().slice(0, 10);
      const dw = workouts.filter((w) => w.startedAt.slice(0, 10) === iso);
      const dr = runs.filter((r) => r.startedAt.slice(0, 10) === iso);
      const cal = dw.reduce((s, w) => s + w.caloriesBurned, 0) + dr.reduce((s, r) => s + r.caloriesBurned, 0);
      const min = Math.round(
        (dw.reduce((s, w) => s + w.durationSeconds, 0) + dr.reduce((s, r) => s + r.durationSeconds, 0)) / 60
      );
      const dist = Math.round(dr.reduce((s, r) => s + r.distanceKm, 0) * 100) / 100;
      return { day: label, calories: cal, minutes: min, distanceKm: dist, active: cal > 0 || min > 0 };
    });

    const recentActivity = [
      ...workouts.map((w) => ({
        id: w.id,
        type: "workout" as const,
        title: w.title,
        date: w.startedAt,
        durationMinutes: Math.round(w.durationSeconds / 60),
        calories: w.caloriesBurned,
        detail: `${Math.round(w.durationSeconds / 60)} min · ${calculateVolume(w.sets).toLocaleString()} kg`
      })),
      ...runs.map((r) => ({
        id: r.id,
        type: "run" as const,
        title: `${r.distanceKm.toFixed(2)} km Run`,
        date: r.startedAt,
        durationMinutes: Math.round(r.durationSeconds / 60),
        calories: r.caloriesBurned,
        detail: `${r.avgPace} · ${Math.round(r.durationSeconds / 60)} min`
      }))
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 8);

    const currentUser = isDemoMode() ? DEMO_USER : null;
    const calTarget = currentUser?.profile?.dailyCalorieTarget || 500;

    return {
      greeting: "",
      user: {
        id: currentUser?.id || "usr_athlete",
        name: currentUser?.name || "Athlete",
        email: currentUser?.email || "athlete@fittrack.app",
        dailyCalorieTarget: calTarget,
        fitnessGoal: currentUser?.profile?.fitnessGoal || "Build muscle",
        runningGoal: currentUser?.profile?.runningGoal || "5K Run"
      },
      stats: {
        todayCalories,
        dailyCalorieTarget: calTarget,
        calorieProgressPercent: Math.min(100, Math.round((todayCalories / calTarget) * 100)),
        currentStreak: computeStreak(allDates),
        totalWorkouts: workouts.length,
        totalRunningDistance
      },
      todayActivity: {
        hasDoneWorkout: workouts.some((w) => w.startedAt.slice(0, 10) === todayIso),
        hasDoneRun: runs.some((r) => r.startedAt.slice(0, 10) === todayIso),
        todayPlan: todayPlan
          ? {
              id: todayPlan.id,
              title: todayPlan.title,
              focus: todayPlan.focus,
              duration: todayPlan.duration,
              targetCalories: todayPlan.targetCalories,
              exercisesCount: todayPlan.exercises.length
            }
          : null
      },
      weeklyBreakdown,
      recentActivity,
      latestYoYoTest: yoyoTests[0]
        ? {
            id: yoyoTests[0].id,
            testType: yoyoTests[0].testType,
            level: yoyoTests[0].level || `Level ${yoyoTests[0].finalLevel}.${yoyoTests[0].finalShuttle}`,
            finalLevel: yoyoTests[0].finalLevel,
            finalShuttle: yoyoTests[0].finalShuttle,
            finalSpeed: yoyoTests[0].finalSpeed,
            distance: yoyoTests[0].distance,
            completedAt: yoyoTests[0].completedAt
          }
        : null
    };
  }
};

function triggerBlobDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const profileService = {
  getProfile: async () => {
    if (isDemoMode()) return DEMO_USER;
    const res = await api.get<{ success: boolean; data: any }>("/profile");
    return res.data;
  },

  updateProfile: async (data: Partial<Profile> & { name?: string; username?: string }) => {
    if (isDemoMode()) {
      const raw = sessionStorage.getItem("fittrack_demo_user");
      const user = raw ? JSON.parse(raw) : { ...DEMO_USER };
      if (data.name) user.name = data.name.trim();
      if (data.username) user.username = data.username.trim().replace(/^@/, "").toLowerCase();
      user.profile = { ...(user.profile || {}), ...data };
      sessionStorage.setItem("fittrack_demo_user", JSON.stringify(user));
      return user;
    }

    try {
      const res = await api.put<{ success: boolean; message: string; data: any }>("/profile", data);
      return res.data;
    } catch (err: any) {
      const saved = localStorage.getItem("fittrack_user");
      if (saved) {
        const user = JSON.parse(saved);
        if (data.name) user.name = data.name.trim();
        if (data.username) user.username = data.username.trim().replace(/^@/, "").toLowerCase();
        user.profile = { ...(user.profile || {}), ...data };
        localStorage.setItem("fittrack_user", JSON.stringify(user));
        return user;
      }
      throw err;
    }
  },

  /**
   * Secure export: uses Authorization header (never puts JWT in URL) and falls back cleanly to local CSV/JSON/GPX generation.
   */
  exportData: async (format: "json" | "csv" | "gpx" = "csv") => {
    const token = localStorage.getItem("fittrack_token");
    if (!isDemoMode() && token && !token.startsWith("secure_jwt_") && !token.startsWith("email_jwt_")) {
      try {
        const res = await fetch(`${API_BASE_URL}/profile/export?format=${format}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const text = await res.text();
          const mime =
            format === "json"
              ? "application/json"
              : format === "gpx"
              ? "application/gpx+xml"
              : "text/csv;charset=utf-8";
          triggerBlobDownload(`fittrack-export.${format}`, text, mime);
          return;
        }
      } catch {
        // Fallback to local export generation
      }
    }

    const [workouts, runs] = await Promise.all([workoutService.getHistory(), runService.getRuns()]);

    if (format === "json") {
      triggerBlobDownload(
        "fittrack-export.json",
        JSON.stringify({ exportedAt: new Date().toISOString(), workouts, runs }, null, 2),
        "application/json"
      );
      return;
    }

    if (format === "gpx") {
      const trksegs = runs
        .map((r) => {
          const pts = (r.routePoints || [])
            .map(
              (p) =>
                `      <trkpt lat="${p.latitude}" lon="${p.longitude}">${
                  p.timestamp ? `<time>${new Date(p.timestamp).toISOString()}</time>` : ""
                }</trkpt>`
            )
            .join("\n");
          return `  <trk><name>${r.distanceKm.toFixed(2)} km Run (${r.startedAt.slice(0, 10)})</name><trkseg>\n${pts}\n  </trkseg></trk>`;
        })
        .join("\n");
      const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="FitTrack">\n${trksegs}\n</gpx>`;
      triggerBlobDownload("fittrack-runs.gpx", gpx, "application/gpx+xml");
      return;
    }

    // CSV export covering workouts and runs
    const rows: string[] = [
      "type,date,title,duration_seconds,distance_km,avg_pace,total_volume_kg,sets_count,notes"
    ];
    for (const w of workouts) {
      const vol = calculateVolume(w.sets || []);
      const safeNotes = (w.notes || "").replace(/"/g, '""');
      rows.push(
        `workout,${w.startedAt.slice(0, 10)},"${w.title.replace(/"/g, '""')}",${w.durationSeconds},0,,${vol},${(w.sets || []).length},"${safeNotes}"`
      );
    }
    for (const r of runs) {
      const safeNotes = (r.notes || "").replace(/"/g, '""');
      rows.push(
        `run,${r.startedAt.slice(0, 10)},"${r.distanceKm.toFixed(2)} km Run",${r.durationSeconds},${r.distanceKm},"${r.avgPace}",0,0,"${safeNotes}"`
      );
    }
    triggerBlobDownload("fittrack-export.csv", rows.join("\n"), "text/csv;charset=utf-8");
  },

  deleteAccount: async () => {
    if (isDemoMode()) {
      sessionStorage.clear();
      return { success: true, message: "Demo session cleared." };
    }
    const res = await api.delete<{ success: boolean; message: string }>("/profile/account");
    return res;
  }
};

export const settingsService = {
  getSettings: async (): Promise<UserSettings> => {
    if (!isDemoMode()) {
      try {
        const res = await api.get<{ success: boolean; data: UserSettings }>("/settings");
        if (res?.data) return res.data;
      } catch {
        // Fallback to localStorage
      }
    }
    const savedTheme = (localStorage.getItem("fittrack_theme") as "light" | "dark" | "system") || "dark";
    const savedUnits = (localStorage.getItem("fittrack_units") as "metric" | "imperial") || "metric";
    const savedNotif = localStorage.getItem("fittrack_notifications") !== "false";
    return {
      id: "local_settings",
      userId: isDemoMode() ? DEMO_USER.id : "local",
      theme: savedTheme,
      units: savedUnits,
      notifications: savedNotif
    };
  },

  updateSettings: async (settings: Partial<UserSettings>): Promise<UserSettings> => {
    if (settings.theme) localStorage.setItem("fittrack_theme", settings.theme);
    if (settings.units) localStorage.setItem("fittrack_units", settings.units);
    if (settings.notifications !== undefined) {
      localStorage.setItem("fittrack_notifications", String(settings.notifications));
    }

    if (!isDemoMode()) {
      try {
        const res = await api.put<{ success: boolean; message: string; data: UserSettings }>("/settings", settings);
        if (res?.data) return res.data;
      } catch {
        // Keep local persistence cleanly
      }
    }

    return {
      id: "local_settings",
      userId: isDemoMode() ? DEMO_USER.id : "local",
      theme: settings.theme || "dark",
      units: settings.units || "metric",
      notifications: settings.notifications ?? true
    };
  }
};

function getLocalYoYoTests(): YoYoTest[] {
  if (isDemoMode()) {
    try {
      const raw = sessionStorage.getItem("ft_demo_yoyo");
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return DEMO_YOYO_TESTS;
  }
  try {
    const raw = localStorage.getItem(LOCAL_YOYO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalYoYoTests(tests: YoYoTest[]) {
  if (isDemoMode()) {
    sessionStorage.setItem("ft_demo_yoyo", JSON.stringify(tests));
    return;
  }
  try {
    localStorage.setItem(LOCAL_YOYO_KEY, JSON.stringify(tests));
  } catch {
    // ignore
  }
}

export const yoyoService = {
  saveTest: async (data: {
    testType?: string;
    finalLevel: number;
    finalShuttle: number;
    finalSpeed: number;
    distance: number;
    duration: number;
    calories: number;
    completedAt?: string;
  }): Promise<YoYoTest> => {
    const newTest: YoYoTest = {
      id: "yoyo_" + Math.random().toString(36).substring(2, 9),
      userId: isDemoMode() ? DEMO_USER.id : "usr_athlete",
      testType: data.testType || "Yo-Yo IR1",
      level: `Level ${data.finalLevel}.${data.finalShuttle}`,
      finalLevel: data.finalLevel,
      finalShuttle: data.finalShuttle,
      finalSpeed: data.finalSpeed,
      distance: data.distance,
      duration: data.duration,
      calories: data.calories,
      completedAt: data.completedAt || new Date().toISOString()
    };

    if (!isDemoMode()) {
      try {
        const res = await api.post<any>("/yoyo-tests", data);
        if (res && res.data) {
          const saved: YoYoTest = res.data.data || res.data;
          const currentTests = getLocalYoYoTests();
          saveLocalYoYoTests([saved, ...currentTests.filter((t) => t.id !== saved.id)]);
          return saved;
        }
      } catch {
        // Fallback
      }
    }

    const currentTests = getLocalYoYoTests();
    saveLocalYoYoTests([newTest, ...currentTests]);
    return newTest;
  },

  getTests: async (): Promise<YoYoTest[]> => {
    if (!isDemoMode()) {
      try {
        const res = await api.get<any>("/yoyo-tests");
        if (res) {
          const list = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : null;
          if (list) {
            saveLocalYoYoTests(list);
            return list;
          }
        }
      } catch {
        // Fallback
      }
    }
    return getLocalYoYoTests();
  },

  getTestById: async (id: string): Promise<YoYoTest> => {
    const current = getLocalYoYoTests();
    return current.find((t) => t.id === id) || DEMO_YOYO_TESTS[0];
  }
};
