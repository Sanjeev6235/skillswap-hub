const User = require('../models/User');

const XP_REWARDS = {
  register:           50,
  profile_complete:   100,
  skill_added:        20,
  swap_sent:          10,
  swap_accepted:      50,
  swap_completed:     150,
  session_completed:  100,
  profile_viewed:     5,
  daily_login:        15,
  review_given:       25,
  forum_post:         10,
  achievement:        75,
};

/**
 * Award XP to a user and recompute their level.
 * @param {string} userId
 * @param {string} reason  key of XP_REWARDS (or any string when `amountOverride` is given)
 * @param {object} io      socket.io instance (optional)
 * @param {number} amountOverride  custom amount (used for badge rewards)
 */
async function awardXP(userId, reason, io = null, amountOverride = null) {
  const amount = amountOverride ?? XP_REWARDS[reason];
  if (!amount) return null;

  const user = await User.findById(userId);
  if (!user || !user.isActive) return null;

  const prevLevel = user.computeLevel();
  user.xp = (user.xp || 0) + amount;
  user.xpHistory = user.xpHistory || [];
  user.xpHistory.push({ amount, reason });
  if (user.xpHistory.length > 50) user.xpHistory = user.xpHistory.slice(-50);

  const newLevel = user.computeLevel();
  user.level = newLevel;
  await user.save();

  if (io) {
    io.to(`user:${userId}`).emit('xp_update', {
      xp: user.xp,
      level: user.level,
      gained: amount,
      reason,
      levelUp: newLevel > prevLevel,
    });
  }
  return user;
}

module.exports = { awardXP, XP_REWARDS };
