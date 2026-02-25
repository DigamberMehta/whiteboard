import { Router } from "express";
import {
  createRoom,
  joinRoom,
  getMyRooms,
  getRoomDetails,
  inviteUser,
} from "../controllers/roomController.js";
import auth from "../middleware/auth.js";
import { createRoomLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// Room creation is limited to 10 / hour per IP
router.post("/", auth, createRoomLimiter, createRoom);
router.get("/", auth, getMyRooms);
router.get("/:roomId", auth, getRoomDetails);
router.post("/:roomId/join", auth, joinRoom);
router.post("/:roomId/invite", auth, inviteUser);

export default router;
