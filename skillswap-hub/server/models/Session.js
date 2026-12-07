const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skill: { type: String, required: true },
  scheduledAt: { type: Date, required: true },
  duration: { type: Number, default: 60 }, // minutes
  status: { type: String, enum: ['pending', 'upcoming', 'in-progress', 'completed', 'cancelled'], default: 'upcoming' },
  type: { type: String, enum: ['video', 'chat', 'in-person'], default: 'video' },
  roomId: String,
  notes: { type: String, maxlength: 1000 },
  rating: { type: Number, min: 1, max: 5 },
  feedback: String,
}, { timestamps: true });

sessionSchema.index({ mentor: 1, scheduledAt: -1 });
sessionSchema.index({ learner: 1, scheduledAt: -1 });

module.exports = mongoose.model('Session', sessionSchema);
