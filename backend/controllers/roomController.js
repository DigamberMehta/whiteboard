import Room from "../models/Room.js";
import User from "../models/User.js";
import WhiteboardSession from "../models/WhiteboardSession.js";
import { sendInviteEmail } from "../config/email.js";
import { emitRoomInvitation } from "../socket/socketHandler.js";

// ─── Create Room ─────────────────────────────────────────────────────────────
export const createRoom = async (req, res) => {
  try {
    const { name } = req.body;

    const room = await Room.create({
      name: name || "Untitled Board",
      host: req.userId,
      participants: [{ user: req.userId, role: "host" }],
    });

    // Create an empty whiteboard session for this room
    await WhiteboardSession.create({
      room: room._id,
      roomId: room.roomId,
      strokes: [],
      chatMessages: [],
    });

    await room.populate("host", "name email");

    res.status(201).json({ room });
  } catch (err) {
    console.error("Create room error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── Join Room ───────────────────────────────────────────────────────────────
export const joinRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findOne({ roomId, isActive: true });
    if (!room) {
      return res.status(404).json({ message: "Room not found or inactive" });
    }

    // Check if user already in room
    const alreadyIn = room.participants.some(
      (p) => p.user.toString() === req.userId.toString(),
    );
    if (!alreadyIn) {
      room.participants.push({ user: req.userId, role: "participant" });
      await room.save();
    }

    await room.populate("host", "name email");
    await room.populate("participants.user", "name email");

    // Get session data
    const session = await WhiteboardSession.findOne({ roomId: room.roomId });

    res.json({ room, session });
  } catch (err) {
    console.error("Join room error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── Get My Rooms ────────────────────────────────────────────────────────────
export const getMyRooms = async (req, res) => {
  try {
    const rooms = await Room.find({
      "participants.user": req.userId,
    })
      .populate("host", "name email")
      .sort({ updatedAt: -1 })
      .limit(20);

    res.json({ rooms });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ─── Get Room Details ────────────────────────────────────────────────────────
export const getRoomDetails = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findOne({ roomId })
      .populate("host", "name email")
      .populate("participants.user", "name email");

    if (!room) return res.status(404).json({ message: "Room not found" });

    res.json({ room });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ─── Invite User ─────────────────────────────────────────────────────────────
export const inviteUser = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Validate room exists
    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    // Check if user exists by email
    const invitedUser = await User.findOne({
      email: email.toLowerCase().trim(),
    });

    // Prepare response
    const response = {
      message: `Invitation sent to ${email}`,
      userFound: !!invitedUser,
      roomId: room.roomId,
      roomName: room.name,
    };

    // If user exists, emit socket notification
    let wasNotified = false;
    if (invitedUser) {
      const hostUser = await User.findById(req.userId);
      wasNotified = emitRoomInvitation(global.io, invitedUser._id.toString(), {
        from: {
          _id: req.userId,
          name: hostUser?.name || "Someone",
        },
        room: {
          roomId: room.roomId,
          name: room.name,
          joinUrl: `${process.env.CLIENT_URL || "http://localhost:5173"}/whiteboard/${room.roomId}`,
        },
      });
    }

    // Send email with nodemailer
    const hostUser = await User.findById(req.userId);
    await sendInviteEmail(email, room, hostUser?.name || "Whiteboard User");

    res.json({
      ...response,
      notified: wasNotified,
    });
  } catch (err) {
    console.error("Invite user error:", err);
    res.status(500).json({ message: "Failed to send invitation" });
  }
};
