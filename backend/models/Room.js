import mongoose from 'mongoose'
import crypto from 'crypto'

const roomSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
    default: () => crypto.randomBytes(4).toString('hex'),  // 8-char hex
  },
  name: {
    type: String,
    default: 'Untitled Board',
    trim: true,
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  participants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['host', 'participant'], default: 'participant' },
    joinedAt: { type: Date, default: Date.now },
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true })

const Room = mongoose.model('Room', roomSchema)
export default Room
