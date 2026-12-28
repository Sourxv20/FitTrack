import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(10)
  .refine((s) => Buffer.byteLength(s) <= 72, "Use at most 72 bytes");
const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,32}$/);
export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    username,
    email: z.string().trim().email().toLowerCase(),
    password: passwordSchema,
    confirmPassword: z.string(),
    code: z.string().regex(/^\d{8}$/),
  })
  .refine((d) => d.password === d.confirmPassword, "Passwords must match");
export const loginSchema = z.object({
  email: z.string().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export const profileUpdateSchema = z.object({
  username: username.optional(),
  name: z.string().min(2).optional(),
  height: z.number().positive().optional().nullable(),
  weight: z.number().positive().optional().nullable(),
  fitnessGoal: z.string().optional().nullable(),
  runningGoal: z.string().optional().nullable(),
  dailyCalorieTarget: z.number().int().positive().optional(),
  bio: z.string().max(500).optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
});

export const settingsUpdateSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  units: z.enum(["metric", "imperial"]).optional(),
  notifications: z.boolean().optional(),
});
