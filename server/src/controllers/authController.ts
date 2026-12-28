import type { Request, Response, NextFunction } from "express";
import { randomInt, randomBytes, createHmac } from "node:crypto";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { registerSchema, loginSchema, passwordSchema } from "../validators/authValidators.js";
import { AuthenticatedRequest, beginSession, endSession } from "../middleware/authMiddleware.js";

const key = process.env.OTP_SECRET || randomBytes(32);
const userFields = {
  id: true,
  name: true,
  username: true,
  email: true,
  createdAt: true,
  profile: true,
  settings: true,
} as const;
const challenge = z.object({
  email: z.string().trim().email().toLowerCase(),
  purpose: z.enum(["register", "reset", "login"]),
});
const verify = challenge.extend({ code: z.string().regex(/^\d{8}$/) });
const hash = (email: string, purpose: string, code: string) =>
  createHmac("sha256", key)
    .update(JSON.stringify([email, purpose, code]))
    .digest("hex");
const invalid = { message: "Invalid or expired code. Request a new one." };

export async function requestCode(req: Request, res: Response, next: NextFunction) {
  try {
    if (!env.codes) {
      res.status(503).json({ message: "Email codes are temporarily unavailable. Please try again later." });
      return;
    }
    const { email, purpose } = challenge.parse(req.body);
    const code = randomInt(10000000, 100000000).toString();
    const record = {
      digest: hash(email, purpose, code),
      expires: new Date(Date.now() + 600000),
      attempts: 0,
    };
    await prisma.challenge.deleteMany({ where: { expires: { lt: new Date() } } });
    await prisma.challenge.upsert({
      where: { email_purpose: { email, purpose } },
      create: { email, purpose, ...record },
      update: record,
    });
    // Identical delivery path for every address, independent of account existence.
    if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
      const delivery = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: "Bearer " + process.env.RESEND_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.MAIL_FROM,
          to: [email],
          subject: "FitTrack verification code",
          text:
            "Your FitTrack " +
            purpose +
            " code is " +
            code +
            ". It expires in 10 minutes. If you did not request this, ignore this email.",
        }),
      });
      if (!delivery.ok) throw new Error("Code delivery unavailable");
    } else if (!env.production) console.info("[local code]", purpose, email, code);
    res.json({
      success: true,
      local: !env.production && !(process.env.RESEND_API_KEY && process.env.MAIL_FROM),
    });
  } catch (e) {
    next(e);
  }
}

async function consume(email: string, purpose: string, code: string) {
  if (!env.codes) return false;
  const where = { email, purpose, attempts: { lt: 5 }, expires: { gt: new Date() } };
  const result = await prisma.challenge.deleteMany({
    where: { ...where, digest: hash(email, purpose, code) },
  });
  if (!result.count) await prisma.challenge.updateMany({ where, data: { attempts: { increment: 1 } } });
  return result.count === 1;
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, code, name, username, password } = registerSchema.parse(req.body);
    if (!(await consume(email, "register", code))) {
      res.status(400).json(invalid);
      return;
    }
    const user = await prisma.user.create({
      data: {
        name,
        username,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        profile: { create: {} },
        settings: { create: {} },
      },
      select: userFields,
    });
    await beginSession(req, res, user.id);
    res.status(201).json({ success: true, data: { user } });
  } catch (e) {
    next(e);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const data = loginSchema.parse(req.body);
    const identifier = data.email.trim().toLowerCase();
    const entry = await prisma.user.findUnique({
      where: identifier.includes("@") ? { email: identifier } : { username: identifier },
      select: { ...userFields, passwordHash: true },
    });
    if (!entry || !(await bcrypt.compare(data.password, entry.passwordHash))) {
      res.status(401).json({ message: "Invalid credentials." });
      return;
    }
    const { passwordHash, ...user } = entry;
    await beginSession(req, res, user.id);
    res.json({ success: true, data: { user } });
  } catch (e) {
    next(e);
  }
}

export async function redeem(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, purpose, code } = verify.parse(req.body);
    const password = purpose === "reset" ? passwordSchema.parse(req.body.password) : null;
    if (purpose === "register" || !(await consume(email, purpose, code))) {
      res.status(400).json(invalid);
      return;
    }
    const user = await prisma.user.findUnique({ where: { email }, select: userFields });
    if (!user) {
      res.status(400).json(invalid);
      return;
    }
    if (password) {
      await prisma.user.update({
        where: { email },
        data: { passwordHash: await bcrypt.hash(password, 12), sessions: { deleteMany: {} } },
      });
      await prisma.challenge.deleteMany({ where: { email } });
      res.json({ success: true });
      return;
    }
    await beginSession(req, res, user.id);
    res.json({ success: true, data: { user } });
  } catch (e) {
    next(e);
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    res.json({
      success: true,
      data: await prisma.user.findUniqueOrThrow({ where: { id: req.userId }, select: userFields }),
    });
  } catch (e) {
    next(e);
  }
}
export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    await endSession(req, res);
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
}
