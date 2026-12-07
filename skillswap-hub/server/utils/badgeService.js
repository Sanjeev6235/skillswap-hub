const User = require('../models/User');
const Achievement = require('../models/Achievement');
const ForumPost = require('../models/ForumPost');
const Session = require('../models/Session');
const { awardXP } = require('./xpService');
const { notify } = require('./notify');

// Keep ids/xp in sync with client/src/pages/AchievementsPage.jsx
const BADGES = {
  first_swap:   { name: 'First Swap',        xp: 100 },
  five_swaps:   { name: 'Swap Streak',       xp: 250 },
  top_rated:    { name: 'Top Rated',         xp: 500 },
  mentor:       { name: 'Mentor',            xp: 400 },
  fast_learner: { name: 'Fast Learner',      xp: 300 },
  expert:       { name: 'Expert',            xp: 600 },
  community:    { name: 'Community Builder', xp: 200 },
  profile_pro:  { name: 'Profile Pro',       xp: 150 },
  bookmarker:   { name: 'Bookmarker',        xp: 100 },
  early_bird:   { name: 'Early Bird',        xp: 200 },
  night_owl:    { name: 'Night Owl',         xp: 150 },
  polyglot:     { name: 'Polyglot',          xp: 350 },
};

const LAUNCH_WINDOW_DAYS = 30;

async function qualifies(user) {
  const q = {};
  q.first_swap   = user.totalSwaps >= 1;
  q.five_swaps   = user.totalSwaps >= 5;
  q.top_rated    = user.ratingCount >= 3 && user.rating >= 4.8;
  q.expert       = user.experienceLevel === 'Expert';
  q.bookmarker   = (user.bookmarks || []).length >= 20;
  q.profile_pro  = !!(user.name && user.bio && user.profilePic && user.location &&
                      user.skillsOffered?.length && user.skillsWanted?.length && user.github);
  q.polyglot     = (user.languages || []).length >= 3;
  // Early Bird: joined within 30 days of LAUNCH_DATE (ISO date in env). Disabled when unset.
  const launch = process.env.LAUNCH_DATE ? new Date(process.env.LAUNCH_DATE) : null;
  q.early_bird   = !!launch && !isNaN(launch) && user.createdAt &&
                   (new Date(user.createdAt) - launch) < LAUNCH_WINDOW_DAYS * 864e5;

  // Queries only when the cheap checks are not enough
  if (!(user.badges || []).includes('community')) {
    q.community = (await ForumPost.countDocuments({ author: user._id })) >= 10;
  }
  if (!(user.badges || []).includes('mentor')) {
    q.mentor = (await Session.countDocuments({ mentor: user._id, status: 'completed' })) >= 10;
  }
  if (!(user.badges || []).includes('fast_learner')) {
    const weekAgo = new Date(Date.now() - 7 * 864e5);
    q.fast_learner = (await Session.countDocuments({
      $or: [{ mentor: user._id }, { learner: user._id }],
      status: 'completed', updatedAt: { $gte: weekAgo },
    })) >= 3;
  }
  if (!(user.badges || []).includes('night_owl')) {
    const done = await Session.find({
      $or: [{ mentor: user._id }, { learner: user._id }], status: 'completed',
    }).select('scheduledAt').lean();
    q.night_owl = done.some(s => new Date(s.scheduledAt).getHours() < 5);
  }
  return q;
}

/**
 * Evaluate all badges for a user and award the newly-earned ones.
 * Safe to call after any relevant action; errors are swallowed.
 */
async function evaluateBadges(userId, io = null) {
  try {
    const user = await User.findById(userId);
    if (!user || !user.isActive) return [];
    const have = new Set(user.badges || []);
    const q = await qualifies(user);
    const earned = [];

    for (const [id, def] of Object.entries(BADGES)) {
      if (have.has(id) || !q[id]) continue;
      try {
        await Achievement.create({ user: user._id, badgeId: id, xpAwarded: def.xp });
      } catch (e) {
        if (e.code === 11000) continue; // already awarded (race)
        throw e;
      }
      await User.updateOne({ _id: user._id }, { $addToSet: { badges: id } });
      await awardXP(user._id, `badge:${id}`, io, def.xp);
      await notify(io, {
        recipient: user._id, type: 'achievement',
        title: `Badge unlocked: ${def.name} 🏆`,
        message: `You earned +${def.xp} XP for "${def.name}".`,
        link: '/achievements',
      });
      earned.push(id);
    }
    return earned;
  } catch (err) {
    console.error('Badge evaluation error:', err.message);
    return [];
  }
}

module.exports = { evaluateBadges, BADGES };
