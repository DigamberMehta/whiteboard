import mongoose from "mongoose";

const strokeSchema = new mongoose.Schema(
  {
    type: { type: String, required: true }, // pen, rect, circle, image, etc.
    points: [{ x: Number, y: Number, time: Number }],
    text: String,
    settings: {
      penStyle: String,
      strokeWidth: Number,
      strokeColor: String,
      fillColor: String,
      opacity: Number,
      fontSize: Number,
      fontFamily: String,
    },
    // Image attachment fields
    dataUrl: String,
    x: Number,
    y: Number,
    width: Number,
    height: Number,
    originalWidth: Number,
    originalHeight: Number,
    selected: Boolean,
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    timestamp: { type: mongoose.Schema.Types.Mixed }, // supports both Date and numeric ms
  },
  { _id: false },
);

const chatMessageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userName: String,
    text: String,
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false },
);

const whiteboardSessionSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    strokes: [strokeSchema],
    chatMessages: [chatMessageSchema],
    snapshot: {
      type: String, // base64 image data
      default: "",
    },
  },
  { timestamps: true },
);

const WhiteboardSession = mongoose.model(
  "WhiteboardSession",
  whiteboardSessionSchema,
);
export default WhiteboardSession;
