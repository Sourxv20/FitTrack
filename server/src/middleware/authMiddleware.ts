import type { Request, Response, NextFunction } from "express";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";

export interface AuthenticatedRequest extends Request {
  userId?: string;
}
const name = env.production ? "__Host-fittrack" : "ft_session";
const options = { httpOnly: true, secure: env.production, sameSite: "lax" as const, path: "/" };
const digest = (key: string) => createHash("sha256").update(key).digest("hex");

function cookie(req: Request) {
  return req.headers.cookie
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(name + "="))
    ?.slice(name.length + 1);
}

export async function beginSession(req: Request, res: Response, userId: string) {
  const token = randomBytes(32).toString("hex");
  const maxAge = 7 * 86400000;
  const previous = cookie(req);
  await prisma.$transaction([
    prisma.session.deleteMany({
      where: { OR: [{ expires: { lt: new Date() } }, ...(previous ? [{ digest: digest(previous) }] : [])] },
    }),
    prisma.session.create({ data: { digest: digest(token), userId, expires: new Date(Date.now() + maxAge) } }),
  ]);
  res.cookie(name, token, { ...options, maxAge });
}

export async function endSession(req: Request, res: Response) {
  const token = cookie(req);
  if (token) await prisma.session.deleteMany({ where: { digest: digest(token) } });
  res.clearCookie(name, options);
}

export async function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const token = cookie(req);
    const session = token && (await prisma.session.findUnique({ where: { digest: digest(token) } }));
    if (!session || session.expires <= new Date()) {
      res.status(401).json({ message: "Please sign in again." });
      return;
    }
    if (req.headers["x-fittrack-user"] && req.headers["x-fittrack-user"] !== session.userId) {
      res.status(401).json({ message: "Your active account changed. Sign in again." });
      return;
    }
    req.userId = session.userId;
    next();
  } catch (error) {
    next(error);
  }
}
