import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import { getRedisClient, isRedisReady } from "./config/redis.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import authRoutes from "./routes/authRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import gdriveRoutes from "./routes/gdriveRoutes.js";
import setupSocket from "./socket/socketHandler.js";

const app = express();
const httpServer = createServer(app);

// ─── Allowed origins (comma-separated CLIENT_URL env var) ────────────────────
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((u) => u.trim());

// ─── Socket.io ───────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Make io globally available for use in controllers
global.io = io;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// ─── Global rate limit ────────────────────────────────────────────────────────
app.use("/api", apiLimiter);

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/gdrive", gdriveRoutes);

// Google OAuth callback (special route — matches redirect_uri)
app.use("/auth/google", gdriveRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── Socket setup ────────────────────────────────────────────────────────────
setupSocket(io);

// ─── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5001;

connectDB().then(async () => {
  // Attempt Redis connection (non-blocking — app works without it)
  const redis = getRedisClient();
  await new Promise((resolve) => setTimeout(resolve, 500)); // small grace period

  // Attach Socket.IO Redis adapter if Redis is available (enables multi-instance scaling)
  if (redis && isRedisReady()) {
    try {
      const pubClient = redis;
      // Duplicate inherits enableOfflineQueue:false — must be connected before adapter uses it
      const subClient = redis.duplicate();
      await subClient.connect().catch(() => {}); // connect before psubscribe fires
      io.adapter(createAdapter(pubClient, subClient));
      console.log("🔄 Socket.IO using Redis adapter");
    } catch (err) {
      console.warn(
        "⚠️  Redis adapter failed, using in-memory adapter:",
        err.message,
      );
    }
  } else {
    console.log("ℹ️  Socket.IO using in-memory adapter (no Redis)");
  }

  httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🔗 WebSocket ready`);
  });
});

httpServer.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `❌ Port ${PORT} already in use. Kill the process and restart.`,
    );
    process.exit(1);
  } else {
    throw err;
  }
});

// Graceful shutdown — releases the port before nodemon restarts
const shutdown = () => {
  console.log("\n🛑 Shutting down gracefully...");
  httpServer.close(() => process.exit(0));
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
