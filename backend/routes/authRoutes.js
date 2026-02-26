import { Router } from "express";
import {
  register,
  login,
  getMe,
  googleAuth,
} from "../controllers/authController.js";
import auth from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// Strict rate limit on auth endpoints (10 req / 15 min per IP)
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleAuth);
router.get("/me", auth, getMe);

export default router;
