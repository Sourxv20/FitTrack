import { Router } from "express";
import { z } from "zod";
import { authenticate, type AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { prisma } from "../config/prisma.js";
const router = Router();
router.use(authenticate);
router.get("/", async (req: AuthenticatedRequest, res, next) => {
  try {
    res.json({ data: await prisma.libraryItem.findMany({ where: { userId: req.userId } }) });
  } catch (e) {
    next(e);
  }
});
const revision = z.number().int().nonnegative();
const text = z.string().max(500);
const list = (shape: z.ZodRawShape) => z.array(z.object(shape).passthrough()).max(5000);
const item = z.discriminatedUnion("key", [
  z.object({
    key: z.literal("ft_user_goals"),
    revision,
    value: z.object({
      weeklyWorkoutsTarget: z.number().positive(),
      weeklyRunKmTarget: z.number().positive(),
      targetWeightKg: z.number().positive(),
    }),
  }),
  z.object({
    key: z.literal("ft_routines"),
    revision,
    value: list({
      id: text,
      name: text,
      focus: text,
      exerciseIds: z.array(text),
      defaultSets: z.number().int().positive().max(100),
    }),
  }),
  z.object({
    key: z.literal("ft_measurements"),
    revision,
    value: list({ date: text, weightKg: z.number().positive() }),
  }),
  z.object({
    key: z.literal("ft_custom_ex"),
    revision,
    value: list({
      id: text,
      name: text,
      equipment: text,
      category: text,
      muscleGroup: text,
      instructions: z.array(z.string()),
    }),
  }),
  z.object({
    key: z.literal("calendar"),
    revision,
    value: z.record(
      z.string().date(),
      z.object({
        name: text,
        detail: text,
        path: z.string().regex(/^\/(running|progress|gym\/workout\/[a-zA-Z0-9_-]+)$/),
      })
    ),
  }),
  z.object({
    key: z.literal("athletics"),
    revision,
    value: list({
      id: text,
      athlete: text,
      mode: text,
      seconds: z.number().positive(),
      meters: z.number().positive(),
    }),
  }),
  z.object({ key: z.literal("preferences"), revision, value: z.object({ focus: text }) }),
]);
router.put("/", async (req: AuthenticatedRequest, res, next) => {
  try {
    const { key, value, revision } = item.parse(req.body);
    const userId = req.userId!;
    if (revision === 0) {
      await prisma.libraryItem.create({ data: { userId, key, value } });
    } else {
      const result = await prisma.libraryItem.updateMany({
        where: { userId, key, revision },
        data: { value, revision: { increment: 1 } },
      });
      if (!result.count) {
        res.status(409).json({ message: "Library changed on another device." });
        return;
      }
    }
    res.json({ revision: revision + 1 });
  } catch (e) {
    next(e);
  }
});
export default router;
