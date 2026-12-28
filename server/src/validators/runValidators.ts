import { z } from "zod";

export const routePointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nullable().optional(),
  speed: z.number().nullable().optional(),
  timestamp: z
    .union([z.string().datetime({ offset: true }), z.number().int().min(0).max(8640000000000000), z.date()])
    .transform((v) => new Date(v))
    .optional(),
  elapsedMs: z.number().int().min(0).max(2147483647).optional().nullable(),
  segment: z.number().int().nonnegative().default(0),
  altitude: z.number().nullable().optional(),
  pointIndex: z.number().int().nonnegative(),
});

export const createRunSchema = z.object({
  clientId: z.string().uuid().optional(),
  startedAt: z.string().datetime().optional(),
  shoe: z.string().max(80).optional(),
  routeName: z.string().max(80).optional(),
  simulated: z.boolean().default(false),
  durationSeconds: z.number().int().positive(),
  distanceKm: z.number().positive(),
  avgPace: z.string().min(1),
  caloriesBurned: z.number().int().nonnegative(),
  notes: z.string().max(1000).optional().nullable(),
  routePoints: z.array(routePointSchema).default([]),
});
