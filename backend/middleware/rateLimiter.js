import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { getRedisClient, isRedisReady } from "../config/redis.js";

/**
 * Creates a Redis-backed store for express-rate-limit.
 * Returns undefined if Redis is not available (falls back to memory store).
 *
 * passOnStoreError: true  →  if Redis is temporarily down the request
 * is allowed through rather than responding with 500.
 */
function makeStore(prefix) {
  // Only use Redis if it's available
  if (!isRedisReady()) {
    return undefined;
  }

  try {
    const client = getRedisClient();
    if (!client) return undefined;

    return new RedisStore({
      prefix: `rl:${prefix}:`,
      // ioredis exposes .call(command, ...args) for raw commands
      sendCommand: (...args) => client.call(...args),
    });
  } catch (err) {
    console.warn(
      `⚠️  Redis store initialization failed for "${prefix}", falling back to memory store:`,
      err.message,
    );
    return undefined;
  }
}

// ─── Auth limiter ─────────────────────────────────────────────────────────────
// /api/auth/login + /api/auth/register
// 10 requests / 15 min per IP — blocks brute-force / credential-stuffing
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many attempts. Please try again in 15 minutes." },
  standardHeaders: true, // sends RateLimit-* headers (RFC draft)
  legacyHeaders: false,
  passOnStoreError: true, // keep working if Redis is down
  store: makeStore("auth"),
});

// ─── General API limiter ──────────────────────────────────────────────────────
// Baseline guard on all /api/* routes
// 200 requests / 15 min per IP
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { message: "Too many requests. Please slow down." },
  standardHeaders: true,
  legacyHeaders: false,
  passOnStoreError: true,
  store: makeStore("api"),
});

// ─── Room creation limiter ────────────────────────────────────────────────────
// POST /api/rooms  →  10 rooms / hour per IP
export const createRoomLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { message: "Room creation limit reached. Try again in 1 hour." },
  standardHeaders: true,
  legacyHeaders: false,
  passOnStoreError: true,
  store: makeStore("room"),
});

// ─── Socket draw-event throttle ───────────────────────────────────────────────
// Lightweight per-socket token bucket — prevents a single malicious / runaway
// client from flooding the server with draw:stroke events over WebSocket.
// 60 stroke events / second is generous for normal drawing.
const drawCounters = new Map(); // socketId -> { count, resetAt }
const DRAW_WINDOW_MS = 1000;
const DRAW_MAX_PER_SEC = 60;

export function socketDrawThrottle(socketId) {
  const now = Date.now();
  const entry = drawCounters.get(socketId);

  if (!entry || now > entry.resetAt) {
    drawCounters.set(socketId, { count: 1, resetAt: now + DRAW_WINDOW_MS });
    return false; // not throttled
  }

  entry.count++;
  return entry.count > DRAW_MAX_PER_SEC;
}

export function clearSocketThrottle(socketId) {
  drawCounters.delete(socketId);
}
