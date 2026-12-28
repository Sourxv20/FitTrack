import { Router } from "express";
import { register, login, requestCode, redeem, getMe, logout } from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import rateLimit from "express-rate-limit";
const router = Router();
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post(
  "/code",
  authLimiter,
  rateLimit({ windowMs: 600000, max: 4, keyGenerator: (req) => String(req.body?.email).trim().toLowerCase() }),
  requestCode
);
router.post("/verify", authLimiter, redeem);
router.post("/logout", logout);
router.get("/me", authenticate, getMe);
export default router;
