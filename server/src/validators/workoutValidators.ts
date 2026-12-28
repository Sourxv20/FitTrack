import { z } from "zod";

export const workoutSetSchema = z.object({
  exerciseId: z.string().min(1, "Exercise ID is required"),
  exercise: z
    .object({
      name: z.string().max(150),
      category: z.string().max(100),
      muscleGroup: z.string().max(200).optional(),
    })
    .optional(),
  setType: z.enum(["standard", "superset", "drop"]).optional(),
  effort: z.number().min(1).max(10).optional(),
  repsInReserve: z.number().int().min(0).max(10).optional(),
  setNumber: z.number().int().positive(),
  weightKg: z.number().nonnegative(),
  reps: z.number().int().nonnegative(),
  completed: z.boolean().default(true),
});

export const createWorkoutSessionSchema = z.object({
  clientId: z.string().uuid().optional(),
  startedAt: z.string().datetime().optional(),
  workoutPlanId: z.string().optional().nullable(),
  title: z.string().min(1, "Workout title is required"),
  durationSeconds: z.number().int().nonnegative(),
  caloriesBurned: z.number().int().nonnegative(),
  exercisesCompletedCount: z.number().int().nonnegative(),
  notes: z.string().max(1000).optional().nullable(),
  sets: z.array(workoutSetSchema).default([]),
});
