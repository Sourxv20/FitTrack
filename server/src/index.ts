import express from "express";
import cors from "cors";
import helmet from "helmet";
import { prisma } from "./config/prisma.js";
import { env } from "./config/env.js";
import libraryRoutes from "./routes/libraryRoutes.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import exerciseRoutes from "./routes/exerciseRoutes.js";
import workoutRoutes from "./routes/workoutRoutes.js";
import runRoutes from "./routes/runRoutes.js";
import progressRoutes from "./routes/progressRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import yoyoRoutes from "./routes/yoyoRoutes.js";

const app = express();
if (env.hosted) app.set("trust proxy", 1);

// Security middleware
app.use(helmet());
const allowed = (origin: string) =>
  origin === env.CLIENT_URL || (!env.production && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin));
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowed(origin)), credentials: true }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    (req.headers["x-fittrack"] !== "1" || (req.headers.origin && !allowed(req.headers.origin)))
  ) {
    res.status(403).json({ message: "Invalid request origin." });
    return;
  }
  next();
});
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Rate limiter for API
app.use("/api", apiLimiter);

// Health check endpoint (available both at /api/health and /health)
const healthHandler = (_req: express.Request, res: express.Response) => {
  res.json({
    status: "ok",
    app: "FITTRACK API",
    tagline: "Train Smarter. Run Stronger. Perform Better.",
    endpoints: {
      auth: "/api/auth",
      health: "/api/health",
    },
    timestamp: new Date().toISOString(),
  });
};
app.get("/api/health", healthHandler);
app.get("/health", healthHandler);

// Liveness stays independent of database readiness so a database outage cannot restart the API.
app.get("/api/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT u."username", s."expires", l."revision", c."purpose" FROM "users" u, "Session" s, "LibraryItem" l, "Challenge" c LIMIT 0`;
    res.json({ accounts: true, codes: env.codes });
  } catch {
    res.status(503).json({ accounts: false, codes: false });
  }
});

app.use("/api/library", libraryRoutes);
app.use("/api/auth", authRoutes);

app.use("/api/profile", profileRoutes);

app.use("/api/exercises", exerciseRoutes);

app.use("/api/workouts", workoutRoutes);

app.use("/api/runs", runRoutes);

app.use("/api/progress", progressRoutes);

app.use("/api/dashboard", dashboardRoutes);

app.use("/api/settings", settingsRoutes);

app.use("/api/yoyo-tests", yoyoRoutes);

// JSON 404 Catch-All Handler (ensures all unhandled endpoints return structured JSON, never HTML)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}. Route not registered on FitTrack API.`,
  });
});

// Error Handling Middleware
app.use(errorHandler);

if (process.env.NODE_ENV !== "test")
  app.listen(env.PORT, () => console.log("FitTrack running on port", env.PORT));
export default app;
