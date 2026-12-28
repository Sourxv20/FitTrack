import { Response, NextFunction } from "express";
import { prisma } from "../config/prisma.js";
import { createRunSchema } from "../validators/runValidators.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { route, bestSegments } from "../utils/route.js";
import { calculateRunningCalories, formatPace } from "../utils/pace.js";

export async function createRun(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const validated = createRunSchema.parse(req.body);
    if (validated.clientId) {
      const existing = await prisma.run.findUnique({
        where: { userId_clientId: { userId: req.userId!, clientId: validated.clientId } },
        include: { routePoints: { orderBy: { pointIndex: "asc" } } },
      });
      if (existing) {
        res.json({ success: true, data: existing });
        return;
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { profile: true },
    });

    const measured = route(validated.routePoints);
    const finalDistance = validated.routePoints.length ? measured.distanceMeters / 1000 : validated.distanceKm;
    if (finalDistance <= 0) {
      res.status(400).json({ message: "Record a longer route before saving." });
      return;
    }
    const finalPace = formatPace(validated.durationSeconds, finalDistance);
    const finalCalories = calculateRunningCalories(
      finalDistance,
      validated.durationSeconds,
      user?.profile?.weight || 72
    );
    const run = await prisma.run.create({
      data: {
        clientId: validated.clientId,
        startedAt: validated.startedAt
          ? new Date(validated.startedAt)
          : new Date(Date.now() - validated.durationSeconds * 1000),
        userId: req.userId!,
        durationSeconds: validated.durationSeconds,
        distanceKm: finalDistance,
        shoe: validated.shoe,
        routeName: validated.routeName,
        simulated: validated.simulated,
        bests: validated.simulated ? {} : bestSegments(measured.acceptedPoints),
        avgPace: finalPace,
        caloriesBurned: finalCalories,
        notes: validated.notes,
        completedAt: new Date(),
        routePoints: {
          create: measured.acceptedPoints.map((pt, idx) => ({
            latitude: pt.latitude,
            altitude: pt.altitude,
            segment: pt.segment,
            elapsedMs: pt.elapsedMs,
            longitude: pt.longitude,
            accuracy: pt.accuracy,
            speed: pt.speed,
            pointIndex: pt.pointIndex ?? idx,
            timestamp: pt.timestamp ? new Date(pt.timestamp) : new Date(),
          })),
        },
      },
      include: {
        routePoints: {
          orderBy: { pointIndex: "asc" },
        },
      },
    });

    if (validated.simulated) {
      res.status(201).json({ success: true, data: run });
      return;
    }
    // Check achievements
    const totalRuns = await prisma.run.count({ where: { userId: req.userId, simulated: false } });
    if (totalRuns === 1) {
      await prisma.achievement.create({
        data: {
          userId: req.userId!,
          type: "FIRST_RUN",
          title: "Road Warrior",
          description: "Completed your first outdoor GPS run.",
          icon: "footprints",
        },
      });
    }

    if (finalDistance >= 5.0) {
      const has5k = await prisma.achievement.findFirst({
        where: { userId: req.userId, type: "5K_COMPLETED" },
      });
      if (!has5k) {
        await prisma.achievement.create({
          data: {
            userId: req.userId!,
            type: "5K_COMPLETED",
            title: "5K Finisher",
            description: "Crushed a 5 kilometer run distance.",
            icon: "trophy",
          },
        });
      }
    }

    res.status(201).json({
      success: true,
      message: "Run saved successfully!",
      data: run,
    });
  } catch (error) {
    next(error);
  }
}

export async function getRuns(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const runs = await prisma.run.findMany({
      where: { userId: req.userId },
      orderBy: { startedAt: "desc" },
      include: {
        _count: {
          select: { routePoints: true },
        },
      },
    });

    res.json({
      success: true,
      count: runs.length,
      data: runs,
    });
  } catch (error) {
    next(error);
  }
}

export async function getRunById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;

    const run = await prisma.run.findFirst({
      where: { id, userId: req.userId },
      include: {
        routePoints: {
          orderBy: { pointIndex: "asc" },
        },
      },
    });

    if (!run) {
      res.status(404).json({ success: false, message: "Run not found." });
      return;
    }

    res.json({
      success: true,
      data: run,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteRun(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;

    const run = await prisma.run.findFirst({
      where: { id, userId: req.userId },
    });

    if (!run) {
      res.status(404).json({ success: false, message: "Run not found." });
      return;
    }

    await prisma.run.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: "Run deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}
