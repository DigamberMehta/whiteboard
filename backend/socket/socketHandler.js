import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Room from "../models/Room.js";
import WhiteboardSession from "../models/WhiteboardSession.js";
import { redisGet, redisSet, redisDel } from "../config/redis.js";
import {
  socketDrawThrottle,
  clearSocketThrottle,
} from "../middleware/rateLimiter.js";

// Cache TTL for room sessions (5 minutes)
const SESSION_CACHE_TTL = 300;

// Track online users per room: { roomId: Map<socketId, {userId, name, color}> }
const roomUsers = new Map();

// Track user socket connections: { userId: socketId } for direct messaging
const userSockets = new Map();

// Random avatar color
const COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#6366f1",
  "#a855f7",
  "#ec4899",
];
const pickColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

// Ensure session exists for a room
async function ensureSessionExists(roomId) {
  let session = await WhiteboardSession.findOne({ roomId });
  if (!session) {
    const room = await Room.findOne({ roomId });
    session = await WhiteboardSession.create({
      room: room?._id,
      roomId,
      strokes: [],
      chatMessages: [],
    });
  }
  return session;
}

/**
 * Get a room's session — checks Redis cache first, falls back to MongoDB.
 * Caches the result for SESSION_CACHE_TTL seconds.
 */
async function getCachedSession(roomId) {
  const cacheKey = `session:${roomId}`;
  const cached = await redisGet(cacheKey);
  if (cached) return cached;

  const session = await WhiteboardSession.findOne({ roomId });
  if (session) {
    await redisSet(cacheKey, session, SESSION_CACHE_TTL);
  }
  return session;
}

/** Bust the session cache after any mutating operation. */
function invalidateSessionCache(roomId) {
  redisDel(`session:${roomId}`);
}

export default function setupSocket(io) {
  // ─── Auth middleware ─────────────────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error("User not found"));

      socket.userId = user._id.toString();
      socket.userName = user.name;
      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`🔌 Connected: ${socket.userName} (${socket.id})`);

    // Track user socket connection for direct messaging
    userSockets.set(socket.userId, socket.id);

    // ─── Join Room ───────────────────────────────────────────────────────
    socket.on("room:join", async ({ roomId }) => {
      socket.join(roomId);
      socket.currentRoom = roomId;

      // Track user in room
      if (!roomUsers.has(roomId)) roomUsers.set(roomId, new Map());
      const users = roomUsers.get(roomId);
      users.set(socket.id, {
        userId: socket.userId,
        name: socket.userName,
        color: pickColor(),
        socketId: socket.id,
        isInCall: false,
      });

      // Send current session to joiner (Redis cache → MongoDB fallback)
      const session = await getCachedSession(roomId);
      if (session) {
        socket.emit("room:session", {
          strokes: session.strokes,
          chatMessages: session.chatMessages,
        });
      }

      // Broadcast updated user list
      const userList = Array.from(users.values());
      io.to(roomId).emit("room:users", userList);

      // Notify others
      socket.to(roomId).emit("room:user-joined", {
        userId: socket.userId,
        name: socket.userName,
      });

      console.log(
        `📋 ${socket.userName} joined room ${roomId} (${users.size} users)`,
      );
    });

    // ─── Leave Room ──────────────────────────────────────────────────────
    socket.on("room:leave", () => {
      leaveRoom(socket, io);
    });

    // ─── Drawing Events ──────────────────────────────────────────────────
    socket.on("draw:stroke", async ({ roomId, stroke }) => {
      // Per-socket throttle: drop excessive events from a single client
      if (socketDrawThrottle(socket.id)) {
        return; // silently drop; don't disconnect the client
      }

      // Broadcast to others in room
      socket.to(roomId).emit("draw:stroke", { stroke, userId: socket.userId });

      // Persist to DB + bust cache
      await ensureSessionExists(roomId);
      await WhiteboardSession.findOneAndUpdate(
        { roomId },
        { $push: { strokes: { ...stroke, userId: socket.userId } } },
        { new: true },
      );
      invalidateSessionCache(roomId);
    });

    socket.on("draw:undo", async ({ roomId }) => {
      socket.to(roomId).emit("draw:undo", { userId: socket.userId });

      // Remove last stroke atomically using $pop to avoid version conflicts
      try {
        await WhiteboardSession.findOneAndUpdate(
          { roomId },
          { $pop: { strokes: 1 } }, // Remove last element
          { new: true },
        );
        invalidateSessionCache(roomId);
      } catch (err) {
        console.error(`❌ Undo failed for room ${roomId}:`, err.message);
      }
    });

    socket.on("draw:redo", async ({ roomId, stroke }) => {
      socket.to(roomId).emit("draw:redo", { stroke, userId: socket.userId });

      if (stroke) {
        await ensureSessionExists(roomId);
        await WhiteboardSession.findOneAndUpdate(
          { roomId },
          { $push: { strokes: { ...stroke, userId: socket.userId } } },
          { new: true },
        );
        invalidateSessionCache(roomId);
      }
    });

    socket.on("draw:clear", async ({ roomId }) => {
      socket.to(roomId).emit("draw:clear", { userId: socket.userId });

      await ensureSessionExists(roomId);
      await WhiteboardSession.findOneAndUpdate(
        { roomId },
        { $set: { strokes: [] } },
        { new: true },
      );
      invalidateSessionCache(roomId);
    });

    // ─── Image Attachment Events ─────────────────────────────────────────
    socket.on("draw:image", async ({ roomId, image }) => {
      // Broadcast to all other users in room
      socket.to(roomId).emit("draw:image", { image, userId: socket.userId });

      // Persist image as a stroke so late-joiners see it via room:session
      await ensureSessionExists(roomId);
      await WhiteboardSession.findOneAndUpdate(
        { roomId },
        {
          $push: {
            strokes: { ...image, selected: false, userId: socket.userId },
          },
        },
        { new: true },
      );
      invalidateSessionCache(roomId);
    });

    socket.on("draw:image-update", async ({ roomId, image }) => {
      // Broadcast updated image position/size to others
      socket
        .to(roomId)
        .emit("draw:image-update", { image, userId: socket.userId });

      // Update the persisted stroke by timestamp
      await WhiteboardSession.findOneAndUpdate(
        { roomId, "strokes.timestamp": image.timestamp },
        {
          $set: {
            "strokes.$.x": image.x,
            "strokes.$.y": image.y,
            "strokes.$.width": image.width,
            "strokes.$.height": image.height,
            "strokes.$.selected": false,
          },
        },
      );
      invalidateSessionCache(roomId);
    });

    socket.on("draw:image-delete", async ({ roomId, timestamp }) => {
      // Broadcast deletion to others
      socket
        .to(roomId)
        .emit("draw:image-delete", { timestamp, userId: socket.userId });

      // Remove the image stroke by timestamp
      await WhiteboardSession.findOneAndUpdate(
        { roomId },
        { $pull: { strokes: { timestamp } } },
      );
      invalidateSessionCache(roomId);
    });

    // ─── Erase Events ────────────────────────────────────────────────────
    socket.on("draw:erase", ({ roomId, erasedIndices }) => {
      socket
        .to(roomId)
        .emit("draw:erase", { erasedIndices, userId: socket.userId });
    });

    // ─── Chat Events ─────────────────────────────────────────────────────
    socket.on("chat:message", async ({ roomId, text }) => {
      const msg = {
        userId: socket.userId,
        userName: socket.userName,
        text,
        timestamp: new Date(),
      };
      io.to(roomId).emit("chat:message", msg);
      await ensureSessionExists(roomId);
      await WhiteboardSession.findOneAndUpdate(
        { roomId },
        { $push: { chatMessages: msg } },
        { new: true },
      );
    });

    // ─── Chat Media (images/files as base64) ─────────────────────────────
    socket.on("chat:media", ({ roomId, dataUrl, fileName, fileType }) => {
      // Broadcast to everyone in room including sender
      io.to(roomId).emit("chat:media", {
        userId: socket.userId,
        userName: socket.userName,
        dataUrl,
        fileName,
        fileType,
        timestamp: new Date(),
      });
    });

    // ─── Chat Typing Indicator ────────────────────────────────────────────
    socket.on("chat:typing", ({ roomId, typing }) => {
      socket.to(roomId).emit("chat:typing", {
        userId: socket.userId,
        userName: socket.userName,
        typing,
      });
    });

    // ─── WebRTC Signaling ─────────────────────────────────────────────────
    // Initiate call: caller sends offer to a specific user in room
    // Initiate call — broadcast offer to ALL others in room (group call support)
    socket.on("call:offer", ({ toSocketId, roomId, offer }) => {
      if (toSocketId) {
        const target = io.sockets.sockets.get(toSocketId);
        if (target) {
          target.emit("call:offer", {
            from: socket.userId,
            fromName: socket.userName,
            fromSocketId: socket.id,
            offer,
          });
        }
      } else if (roomId) {
        // Fallback backward compatibility
        socket.to(roomId).emit("call:offer", {
          from: socket.userId,
          fromName: socket.userName,
          fromSocketId: socket.id,
          offer,
        });
      }
    });

    // Callee answers using caller's socketId for direct routing
    socket.on("call:answer", ({ toSocketId, answer }) => {
      const target = io.sockets.sockets.get(toSocketId);
      if (target) {
        target.emit("call:answer", {
          from: socket.userId,
          fromSocketId: socket.id,
          answer,
        });
      }
    });

    // ICE candidates using socketId for direct routing
    socket.on("call:ice", ({ toSocketId, candidate }) => {
      const target = io.sockets.sockets.get(toSocketId);
      if (target && candidate) {
        target.emit("call:ice", {
          from: socket.userId,
          fromSocketId: socket.id,
          candidate,
        });
      }
    });

    // End/reject — broadcast to room or specific socket
    socket.on("call:end", ({ toSocketId, roomId }) => {
      if (toSocketId) {
        const target = io.sockets.sockets.get(toSocketId);
        if (target)
          target.emit("call:end", {
            from: socket.userId,
            fromSocketId: socket.id,
          });
      } else if (roomId) {
        socket
          .to(roomId)
          .emit("call:end", { from: socket.userId, fromSocketId: socket.id });
      }
    });

    socket.on("call:status-update", ({ roomId, isInCall }) => {
      const users = roomUsers.get(roomId);
      if (users && users.has(socket.id)) {
        const userData = users.get(socket.id);
        users.set(socket.id, { ...userData, isInCall });
        io.to(roomId).emit("room:users", Array.from(users.values()));
      }
    });

    // ─── Save Snapshot ───────────────────────────────────────────────────
    socket.on("session:save-snapshot", async ({ roomId, snapshot }) => {
      await ensureSessionExists(roomId);
      await WhiteboardSession.findOneAndUpdate(
        { roomId },
        { $set: { snapshot } },
        { new: true },
      );
      socket.emit("session:snapshot-saved");
    });

    // ─── Cursor / Presence ───────────────────────────────────────────────
    socket.on("cursor:move", ({ roomId, x, y }) => {
      socket.to(roomId).emit("cursor:move", {
        userId: socket.userId,
        name: socket.userName,
        x,
        y,
      });
    });

    // ─── Disconnect ──────────────────────────────────────────────────────
    socket.on("disconnect", () => {
      console.log(`🔌 Disconnected: ${socket.userName} (${socket.id})`);
      clearSocketThrottle(socket.id); // clean up throttle counter
      userSockets.delete(socket.userId); // Remove from user socket tracking
      leaveRoom(socket, io);
    });
  });
}

function leaveRoom(socket, io) {
  const roomId = socket.currentRoom;
  if (!roomId) return;

  socket.leave(roomId);

  const users = roomUsers.get(roomId);
  if (users) {
    users.delete(socket.id);
    if (users.size === 0) {
      roomUsers.delete(roomId);
    } else {
      io.to(roomId).emit("room:users", Array.from(users.values()));
    }
  }

  socket.to(roomId).emit("room:user-left", {
    userId: socket.userId,
    name: socket.userName,
  });

  socket.currentRoom = null;
}

// Find a connected socket by userId
function findSocketByUserId(io, userId) {
  for (const [, socket] of io.sockets.sockets) {
    if (socket.userId === userId) return socket;
  }
  return null;
}

// Export helper to emit room invitations to users
export function emitRoomInvitation(io, userId, invitationData) {
  const socket = findSocketByUserId(io, userId);
  if (socket) {
    socket.emit("room:invite", invitationData);
    return true;
  }
  return false; // User not connected
}
