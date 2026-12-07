const mongoose = require('mongoose');

const swapRequestSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skillOffered: { type: String, required: true },
  skillRequested: { type: String, required: true },
  message: { type: String, default: '', maxlength: 1000 },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'completed', 'cancelled'],
    default: 'pending'
  },
  rating: { type: Number, min: 1, max: 5 },
  review: { type: String },
  ratedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

swapRequestSchema.index({ senderId: 1, status: 1 });
swapRequestSchema.index({ receiverId: 1, status: 1 });

module.exports = mongoose.model('SwapRequest', swapRequestSchema);
