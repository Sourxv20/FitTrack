import { User, WorkoutSession, Run, YoYoTest } from "../types";
import { BodyMeasurementEntry, SavedRoutine } from "../services/localStore";

const daysAgoIso = (days: number, hour = 18): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
};

const daysAgoDate = (days: number): string => daysAgoIso(days).slice(0, 10);

export const DEMO_USER: User = {
  id: "demo_athlete_alex",
  name: "Sourav Pandey",
  username: "sourav20",
  email: "demo@fittrack.app",
  createdAt: daysAgoIso(45, 9),
  profile: {
    id: "demo_prof_alex",
    userId: "demo_athlete_alex",
    height: 179,
    weight: 74.2,
    fitnessGoal: "Build muscle",
    runningGoal: "Sub-22 5K",
    dailyCalorieTarget: 550,
    bio: "Hybrid strength and 5K runner training 4 gym sessions and 3 runs per week."
  },
  settings: {
    id: "demo_set_alex",
    userId: "demo_athlete_alex",
    theme: "dark",
    units: "metric",
    notifications: true
  }
};

export const DEMO_ROUTINES: SavedRoutine[] = [
  {
    id: "rtn_upper_push",
    name: "Upper Push A",
    focus: "Chest · Shoulders · Triceps",
    exerciseIds: ["bench-press", "incline-dumbbell-press", "overhead-press", "lateral-raises", "tricep-pushdowns"],
    defaultSets: 3,
    createdAt: daysAgoIso(30)
  },
  {
    id: "rtn_pull_strength",
    name: "Pull & Posterior",
    focus: "Back · Rear Delts · Biceps",
    exerciseIds: ["barbell-row", "lat-pulldown", "face-pulls", "barbell-curl", "hammer-curls"],
    defaultSets: 3,
    createdAt: daysAgoIso(28)
  },
  {
    id: "rtn_lower_power",
    name: "Lower Body Strength",
    focus: "Quads · Hamstrings · Calves",
    exerciseIds: ["barbell-squat", "romanian-deadlift", "leg-press", "leg-curls", "standing-calf-raise"],
    defaultSets: 4,
    createdAt: daysAgoIso(25)
  }
];

export const DEMO_WORKOUTS: WorkoutSession[] = [
  {
    id: "demo_ws_1",
    userId: DEMO_USER.id,
    workoutPlanId: "monday",
    title: "Upper Push A",
    startedAt: daysAgoIso(1, 18),
    completedAt: daysAgoIso(1, 19),
    durationSeconds: 3180,
    caloriesBurned: 368,
    exercisesCompletedCount: 4,
    notes: "Controlled eccentric on bench, hit 82.5 kg for 6 clean reps.",
    sets: [
      { id: "ds1", exerciseId: "bench-press", setNumber: 1, weightKg: 77.5, reps: 8, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } },
      { id: "ds2", exerciseId: "bench-press", setNumber: 2, weightKg: 80, reps: 7, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } },
      { id: "ds3", exerciseId: "bench-press", setNumber: 3, weightKg: 82.5, reps: 6, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } },
      { id: "ds4", exerciseId: "incline-dumbbell-press", setNumber: 1, weightKg: 28, reps: 10, completed: true, exercise: { name: "Incline Dumbbell Press", category: "Chest", muscleGroup: "Upper Chest" } },
      { id: "ds5", exerciseId: "incline-dumbbell-press", setNumber: 2, weightKg: 28, reps: 9, completed: true, exercise: { name: "Incline Dumbbell Press", category: "Chest", muscleGroup: "Upper Chest" } },
      { id: "ds6", exerciseId: "lateral-raises", setNumber: 1, weightKg: 12, reps: 14, completed: true, exercise: { name: "Dumbbell Lateral Raise", category: "Shoulders", muscleGroup: "Lateral Deltoid" } },
      { id: "ds7", exerciseId: "tricep-pushdowns", setNumber: 1, weightKg: 27.5, reps: 12, completed: true, exercise: { name: "Rope Tricep Pushdown", category: "Triceps", muscleGroup: "Triceps Brachii" } }
    ]
  },
  {
    id: "demo_ws_2",
    userId: DEMO_USER.id,
    workoutPlanId: "wednesday",
    title: "Lower Body Strength",
    startedAt: daysAgoIso(3, 17),
    completedAt: daysAgoIso(3, 18),
    durationSeconds: 3420,
    caloriesBurned: 412,
    exercisesCompletedCount: 3,
    notes: "Paused bottom reps on warm-up sets; depth felt solid.",
    sets: [
      { id: "ds8", exerciseId: "barbell-squat", setNumber: 1, weightKg: 102.5, reps: 6, completed: true, exercise: { name: "Barbell Back Squat", category: "Legs", muscleGroup: "Quadriceps & Glutes" } },
      { id: "ds9", exerciseId: "barbell-squat", setNumber: 2, weightKg: 107.5, reps: 5, completed: true, exercise: { name: "Barbell Back Squat", category: "Legs", muscleGroup: "Quadriceps & Glutes" } },
      { id: "ds10", exerciseId: "barbell-squat", setNumber: 3, weightKg: 112.5, reps: 4, completed: true, exercise: { name: "Barbell Back Squat", category: "Legs", muscleGroup: "Quadriceps & Glutes" } },
      { id: "ds11", exerciseId: "romanian-deadlift", setNumber: 1, weightKg: 97.5, reps: 8, completed: true, exercise: { name: "Romanian Deadlift", category: "Legs", muscleGroup: "Hamstrings & Glutes" } },
      { id: "ds12", exerciseId: "romanian-deadlift", setNumber: 2, weightKg: 102.5, reps: 8, completed: true, exercise: { name: "Romanian Deadlift", category: "Legs", muscleGroup: "Hamstrings & Glutes" } }
    ]
  },
  {
    id: "demo_ws_3",
    userId: DEMO_USER.id,
    workoutPlanId: "tuesday",
    title: "Pull & Posterior",
    startedAt: daysAgoIso(5, 18),
    completedAt: daysAgoIso(5, 19),
    durationSeconds: 2890,
    caloriesBurned: 334,
    exercisesCompletedCount: 3,
    sets: [
      { id: "ds13", exerciseId: "barbell-deadlift", setNumber: 1, weightKg: 132.5, reps: 5, completed: true, exercise: { name: "Barbell Deadlift", category: "Back", muscleGroup: "Erector Spinae & Posterior Chain" } },
      { id: "ds14", exerciseId: "barbell-deadlift", setNumber: 2, weightKg: 137.5, reps: 4, completed: true, exercise: { name: "Barbell Deadlift", category: "Back", muscleGroup: "Erector Spinae & Posterior Chain" } },
      { id: "ds15", exerciseId: "barbell-row", setNumber: 1, weightKg: 72.5, reps: 9, completed: true, exercise: { name: "Bent-Over Barbell Row", category: "Back", muscleGroup: "Mid Back & Lats" } },
      { id: "ds16", exerciseId: "lat-pulldown", setNumber: 1, weightKg: 62.5, reps: 10, completed: true, exercise: { name: "Wide-Grip Lat Pulldown", category: "Back", muscleGroup: "Latissimus Dorsi" } }
    ]
  },
  {
    id: "demo_ws_4",
    userId: DEMO_USER.id,
    workoutPlanId: "monday",
    title: "Upper Push A",
    startedAt: daysAgoIso(9, 18),
    completedAt: daysAgoIso(9, 19),
    durationSeconds: 3040,
    caloriesBurned: 350,
    exercisesCompletedCount: 3,
    sets: [
      { id: "ds17", exerciseId: "bench-press", setNumber: 1, weightKg: 75, reps: 8, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } },
      { id: "ds18", exerciseId: "bench-press", setNumber: 2, weightKg: 77.5, reps: 7, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } },
      { id: "ds19", exerciseId: "bench-press", setNumber: 3, weightKg: 80, reps: 5, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } }
    ]
  },
  {
    id: "demo_ws_5",
    userId: DEMO_USER.id,
    workoutPlanId: "wednesday",
    title: "Lower Body Strength",
    startedAt: daysAgoIso(12, 17),
    completedAt: daysAgoIso(12, 18),
    durationSeconds: 3260,
    caloriesBurned: 390,
    exercisesCompletedCount: 2,
    sets: [
      { id: "ds20", exerciseId: "barbell-squat", setNumber: 1, weightKg: 100, reps: 6, completed: true, exercise: { name: "Barbell Back Squat", category: "Legs", muscleGroup: "Quadriceps & Glutes" } },
      { id: "ds21", exerciseId: "barbell-squat", setNumber: 2, weightKg: 105, reps: 5, completed: true, exercise: { name: "Barbell Back Squat", category: "Legs", muscleGroup: "Quadriceps & Glutes" } }
    ]
  },
  {
    id: "demo_ws_6",
    userId: DEMO_USER.id,
    workoutPlanId: "monday",
    title: "Upper Push A",
    startedAt: daysAgoIso(21, 18),
    completedAt: daysAgoIso(21, 19),
    durationSeconds: 2950,
    caloriesBurned: 340,
    exercisesCompletedCount: 2,
    sets: [
      { id: "ds22", exerciseId: "bench-press", setNumber: 1, weightKg: 72.5, reps: 8, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } },
      { id: "ds23", exerciseId: "bench-press", setNumber: 2, weightKg: 75, reps: 6, completed: true, exercise: { name: "Barbell Bench Press", category: "Chest", muscleGroup: "Pectoralis Major" } }
    ]
  }
];

function buildLoopPoints(baseLat: number, baseLng: number, radiusLat: number, radiusLng: number, count: number, startedIso: string, durationSec: number) {
  const startMs = new Date(startedIso).getTime();
  return Array.from({ length: count }).map((_, i) => {
    const theta = (i / Math.max(1, count - 1)) * Math.PI * 2;
    return {
      latitude: Number((baseLat + Math.sin(theta) * radiusLat).toFixed(6)),
      longitude: Number((baseLng + Math.cos(theta) * radiusLng).toFixed(6)),
      accuracy: 6 + (i % 5),
      speed: 3.3,
      timestamp: new Date(startMs + Math.round((i / Math.max(1, count - 1)) * durationSec * 1000)).toISOString(),
      pointIndex: i
    };
  });
}

export const DEMO_RUNS: Run[] = [
  {
    id: "demo_run_1",
    userId: DEMO_USER.id,
    startedAt: daysAgoIso(2, 7),
    completedAt: daysAgoIso(2, 7),
    durationSeconds: 1584,
    distanceKm: 5.24,
    avgPace: "5:02 /km",
    caloriesBurned: 389,
    notes: "Tempo progression — negative split on km 4 and 5.",
    routePoints: buildLoopPoints(28.6129, 77.2295, 0.0068, 0.0085, 24, daysAgoIso(2, 7), 1584)
  },
  {
    id: "demo_run_2",
    userId: DEMO_USER.id,
    startedAt: daysAgoIso(4, 7),
    completedAt: daysAgoIso(4, 7),
    durationSeconds: 1095,
    distanceKm: 3.48,
    avgPace: "5:15 /km",
    caloriesBurned: 261,
    notes: "Intervals: 6 x 400m with 90s jog recovery.",
    routePoints: buildLoopPoints(28.6129, 77.2295, 0.0045, 0.0055, 18, daysAgoIso(4, 7), 1095)
  },
  {
    id: "demo_run_3",
    userId: DEMO_USER.id,
    startedAt: daysAgoIso(6, 7),
    completedAt: daysAgoIso(6, 8),
    durationSeconds: 3190,
    distanceKm: 10.12,
    avgPace: "5:15 /km",
    caloriesBurned: 756,
    notes: "Long aerobic run — steady heart rate through 10K.",
    routePoints: buildLoopPoints(28.6129, 77.2295, 0.011, 0.014, 36, daysAgoIso(6, 7), 3190)
  },
  {
    id: "demo_run_4",
    userId: DEMO_USER.id,
    startedAt: daysAgoIso(10, 7),
    completedAt: daysAgoIso(10, 7),
    durationSeconds: 1640,
    distanceKm: 5.18,
    avgPace: "5:17 /km",
    caloriesBurned: 382,
    notes: "Easy recovery loop.",
    routePoints: buildLoopPoints(28.6129, 77.2295, 0.0064, 0.0082, 20, daysAgoIso(10, 7), 1640)
  },
  {
    id: "demo_run_5",
    userId: DEMO_USER.id,
    startedAt: daysAgoIso(16, 7),
    completedAt: daysAgoIso(16, 7),
    durationSeconds: 1712,
    distanceKm: 5.12,
    avgPace: "5:34 /km",
    caloriesBurned: 376,
    notes: "Aerobic base run.",
    routePoints: buildLoopPoints(28.6129, 77.2295, 0.0062, 0.0079, 20, daysAgoIso(16, 7), 1712)
  }
];

export const DEMO_YOYO_TESTS: YoYoTest[] = [
  {
    id: "demo_yoyo_1",
    userId: DEMO_USER.id,
    testType: "Yo-Yo IR1",
    level: "Level 16.4",
    finalLevel: 16,
    finalShuttle: 4,
    finalSpeed: 16.5,
    distance: 1320,
    duration: 572,
    calories: 158,
    completedAt: daysAgoIso(8, 17)
  },
  {
    id: "demo_yoyo_2",
    userId: DEMO_USER.id,
    testType: "Yo-Yo IR1",
    level: "Level 15.6",
    finalLevel: 15,
    finalShuttle: 6,
    finalSpeed: 16.0,
    distance: 1080,
    duration: 486,
    calories: 134,
    completedAt: daysAgoIso(24, 17)
  }
];

export const DEMO_BODY_MEASUREMENTS: BodyMeasurementEntry[] = [
  { id: "bm1", date: daysAgoDate(28), weightKg: 75.4, bodyFatPct: 16.1, waistCm: 83.2 },
  { id: "bm2", date: daysAgoDate(21), weightKg: 75.1, bodyFatPct: 15.8, waistCm: 82.8 },
  { id: "bm3", date: daysAgoDate(14), weightKg: 74.7, bodyFatPct: 15.5, waistCm: 82.4 },
  { id: "bm4", date: daysAgoDate(7), weightKg: 74.4, bodyFatPct: 15.2, waistCm: 82.0 },
  { id: "bm5", date: daysAgoDate(1), weightKg: 74.2, bodyFatPct: 15.0, waistCm: 81.8 }
];
