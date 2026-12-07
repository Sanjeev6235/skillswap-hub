const mongoose = require('mongoose');

const userAchievementSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  badgeId: { type: String, required: true },
  xpAwarded: { type: Number, default: 0 },
  earnedAt: { type: Date, default: Date.now },
});

userAchievementSchema.index({ user: 1, badgeId: 1 }, { unique: true });

module.exports = mongoose.model('Achievement', userAchievementSchema);
