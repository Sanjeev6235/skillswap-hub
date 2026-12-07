const mongoose = require('mongoose');
const User = require('../models/User');
const SwapRequest = require('../models/SwapRequest');
const Session = require('../models/Session');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const Achievement = require('../models/Achievement');
const ForumPost = require('../models/ForumPost');
const { awardXP } = require('../utils/xpService');
const { notify } = require('../utils/notify');
const { evaluateBadges } = require('../utils/badgeService');
const { cleanList, safeUrl, str } = require('../utils/sanitize');
const escapeRegex = require('../utils/escapeRegex');
const { SELF_SELECT, PUBLIC_SELECT } = require('../utils/userFields');

const LEVELS = ['Beginner', 'Intermediate', 'Expert'];
const AVAILABILITY = ['Online', 'Offline', 'Flexible'];
const VIEW_THROTTLE_MS = 6 * 60 * 60 * 1000; // count/notify a repeat viewer at most once per 6h

// ── PROFILE ────────────────────────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    res.json(await User.findById(req.user._id).select(SELF_SELECT));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Pure read – no side effects (profile views are recorded via POST /:id/view)
exports.getUserById = async (req, res) => {
  try {
    const isMe = req.params.id === req.user._id.toString();
    const filter = isMe ? { _id: req.params.id } : { _id: req.params.id, isActive: true, isBanned: { $ne: true } };
    const user = await User.findOne(filter).select(isMe ? SELF_SELECT : PUBLIC_SELECT);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.recordProfileView = async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString()) return res.json({ counted: false });

    const target = await User.findById(targetId).select('_id isActive isBanned');
    if (!target || !target.isActive || target.isBanned)
      return res.status(404).json({ message: 'User not found' });

    const recent = await Notification.findOne({
      recipient: targetId, sender: req.user._id, type: 'system', title: 'Profile Viewed',
      createdAt: { $gte: new Date(Date.now() - VIEW_THROTTLE_MS) },
    }).select('_id');
    if (recent) return res.json({ counted: false });

    const io = req.app.get('io');
    await User.findByIdAndUpdate(targetId, { $inc: { profileViews: 1 } });
    await awardXP(targetId, 'profile_viewed', io);
    await notify(io, {
      recipient: targetId, sender: req.user._id, type: 'system',
      title: 'Profile Viewed',
      message: `${req.user.name} viewed your profile`,
      link: `/users/${req.user._id}`,
    });
    res.json({ counted: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const b = req.body;
    const updates = {};

    if (b.name !== undefined) {
      const name = str(b.name, 80);
      if (!name) return res.status(400).json({ message: 'Name cannot be empty' });
      updates.name = name;
    }
    if (b.bio !== undefined) updates.bio = str(b.bio, 1000);
    if (b.profilePic !== undefined) updates.profilePic = safeUrl(b.profilePic, 500);
    if (b.location !== undefined) updates.location = str(b.location, 100);
    if (b.timezone !== undefined) updates.timezone = str(b.timezone, 60);
    if (b.github !== undefined) updates.github = safeUrl(b.github);
    if (b.linkedin !== undefined) updates.linkedin = safeUrl(b.linkedin);
    if (b.website !== undefined) updates.website = safeUrl(b.website);
    if (b.experienceLevel !== undefined) {
      if (!LEVELS.includes(b.experienceLevel)) return res.status(400).json({ message: 'Invalid experience level' });
      updates.experienceLevel = b.experienceLevel;
    }
    if (b.availability !== undefined) {
      if (!AVAILABILITY.includes(b.availability)) return res.status(400).json({ message: 'Invalid availability' });
      updates.availability = b.availability;
    }
    if (b.skillsOffered !== undefined) updates.skillsOffered = cleanList(b.skillsOffered);
    if (b.skillsWanted !== undefined) updates.skillsWanted = cleanList(b.skillsWanted);
    if (b.languages !== undefined) updates.languages = cleanList(b.languages, { max: 15, maxLen: 30 });

    const oldUser = await User.findById(req.user._id);
    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true })
      .select(SELF_SELECT);

    const io = req.app.get('io');

    if (updates.bio && !oldUser.bio && updates.bio.length > 10)
      await awardXP(req.user._id, 'profile_complete', io);

    // XP for skills that are genuinely new (compare case-insensitively per list)
    const known = new Set([...(oldUser.skillsOffered || []), ...(oldUser.skillsWanted || [])].map(s => s.toLowerCase()));
    const added = [...(updates.skillsOffered || []), ...(updates.skillsWanted || [])]
      .filter(s => !known.has(s.toLowerCase()));
    const uniqueAdded = new Set(added.map(s => s.toLowerCase())).size;
    if (uniqueAdded > 0) await awardXP(req.user._id, 'skill_added', io, 20 * Math.min(uniqueAdded, 5));

    await evaluateBadges(req.user._id, io);
    res.json(await User.findById(req.user._id).select(SELF_SELECT) || updated);
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
    res.status(500).json({ message: error.message });
  }
};

// ── DISCOVERY ──────────────────────────────────────────────────────────────────
const exactCI = (arr = []) => arr.map(s => new RegExp(`^${escapeRegex(s)}$`, 'i'));

exports.getSuggestions = async (req, res) => {
  try {
    const me = await User.findById(req.user._id);
    const offered = me.skillsOffered || [];
    const wanted = me.skillsWanted || [];
    const base = { _id: { $ne: req.user._id }, isActive: true, isBanned: { $ne: true } };

    let matches = [];
    if (offered.length || wanted.length) {
      const or = [];
      if (offered.length) or.push({ skillsWanted: { $in: exactCI(offered) } });
      if (wanted.length) or.push({ skillsOffered: { $in: exactCI(wanted) } });
      matches = await User.find({ ...base, $or: or }).select(PUBLIC_SELECT).limit(30).lean();
    }

    const offeredSet = new Set(offered.map(s => s.toLowerCase()));
    const wantedSet = new Set(wanted.map(s => s.toLowerCase()));
    const scored = matches.map(u => {
      const theyWantWhatIOffer = (u.skillsWanted || []).filter(s => offeredSet.has(s.toLowerCase())).length;
      const theyOfferWhatIWant = (u.skillsOffered || []).filter(s => wantedSet.has(s.toLowerCase())).length;
      return { ...u, matchScore: theyWantWhatIOffer * 2 + theyOfferWhatIWant * 2 };
    }).sort((a, b) => b.matchScore - a.matchScore || b.rating - a.rating);

    // Fill with popular people so brand-new accounts still see someone to talk to
    if (scored.length < 6) {
      const have = new Set([req.user._id.toString(), ...scored.map(u => u._id.toString())]);
      const extra = await User.find({ ...base, _id: { $nin: [...have] } })
        .select(PUBLIC_SELECT).sort({ xp: -1 }).limit(6 - scored.length).lean();
      extra.forEach(u => scored.push({ ...u, matchScore: 0 }));
    }
    res.json(scored);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.searchUsers = async (req, res) => {
  try {
    const { q, skill, level, availability, minRating } = req.query;
    const limit = Math.min(100, parseInt(req.query.limit) || 60);
    const and = [{ _id: { $ne: req.user._id }, isActive: true, isBanned: { $ne: true } }];

    if (q && String(q).trim()) {
      const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
      and.push({ $or: [{ name: rx }, { skillsOffered: rx }, { skillsWanted: rx }, { bio: rx }] });
    }
    if (skill && String(skill).trim()) {
      const rx = new RegExp(escapeRegex(String(skill).trim()), 'i');
      and.push({ $or: [{ skillsOffered: rx }, { skillsWanted: rx }] });
    }
    if (LEVELS.includes(level)) and.push({ experienceLevel: level });
    if (AVAILABILITY.includes(availability)) and.push({ availability });
    if (minRating && !isNaN(Number(minRating))) and.push({ rating: { $gte: Number(minRating) } });

    const users = await User.find({ $and: and }).select(PUBLIC_SELECT)
      .sort({ rating: -1, xp: -1 }).limit(limit);
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── BOOKMARKS ──────────────────────────────────────────────────────────────────
exports.toggleBookmark = async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString())
      return res.status(400).json({ message: 'You cannot bookmark yourself' });
    if (!(await User.exists({ _id: targetId })))
      return res.status(404).json({ message: 'User not found' });

    const user = await User.findById(req.user._id);
    const idx = user.bookmarks.findIndex(id => id.toString() === targetId);
    if (idx === -1) user.bookmarks.push(targetId);
    else user.bookmarks.splice(idx, 1);
    await user.save();

    await evaluateBadges(req.user._id, req.app.get('io'));
    res.json({ bookmarks: user.bookmarks, bookmarked: idx === -1 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBookmarks = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'bookmarks', select: PUBLIC_SELECT, match: { isActive: true, isBanned: { $ne: true } },
    });
    res.json(user.bookmarks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── XP / LEADERBOARD ───────────────────────────────────────────────────────────
exports.getXpHistory = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('xp level xpHistory badges');
    res.json({
      xp: user.xp,
      level: user.level,
      xpHistory: (user.xpHistory || []).slice().reverse().slice(0, 20),
      badges: user.badges || [],
      levels: User.XP_LEVELS,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getLeaderboard = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);
    const search = req.query.search?.trim() || '';
    const skill = req.query.skill?.trim() || '';

    const and = [{ isActive: true, isBanned: { $ne: true } }];
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      and.push({ $or: [{ name: rx }, { skillsOffered: rx }] });
    }
    if (skill) and.push({ skillsOffered: new RegExp(escapeRegex(skill), 'i') });
    const matchStage = { $and: and };

    const total = await User.countDocuments(matchStage);
    const users = await User.find(matchStage)
      .select('name profilePic xp level rating ratingCount badges skillsOffered totalSwaps')
      .sort({ xp: -1, level: -1, rating: -1 })
      .skip((page - 1) * limit).limit(limit).lean();

    const ranked = users.map((u, i) => ({
      _id: u._id,
      name: u.name,
      avatar: u.profilePic || '',
      xp: u.xp || 0,
      level: u.level || 1,
      rating: u.rating || 0,
      ratingCount: u.ratingCount || 0,
      achievements: (u.badges || []).length,
      skills: u.skillsOffered || [],
      totalSwaps: u.totalSwaps || 0,
      rank: (page - 1) * limit + i + 1,
    }));

    res.json({ success: true, users: ranked, pagination: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── PORTFOLIO ──────────────────────────────────────────────────────────────────
exports.getPortfolio = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('portfolio');
    res.json((user.portfolio || []).slice().reverse());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addPortfolioItem = async (req, res) => {
  try {
    const title = str(req.body.title, 120);
    if (!title) return res.status(400).json({ message: 'Title is required' });
    const type = ['project', 'certificate', 'resume', 'link'].includes(req.body.type) ? req.body.type : 'project';
    const tags = cleanList(
      Array.isArray(req.body.tags) ? req.body.tags : String(req.body.tags || '').split(','),
      { max: 10, maxLen: 40 }
    );

    const user = await User.findById(req.user._id);
    if ((user.portfolio || []).length >= 50)
      return res.status(400).json({ message: 'Portfolio is full (max 50 items)' });

    user.portfolio.push({ title, type, tags, desc: str(req.body.desc, 1000), url: safeUrl(req.body.url, 500) });
    await user.save();
    res.status(201).json(user.portfolio[user.portfolio.length - 1]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deletePortfolioItem = async (req, res) => {
  try {
    const result = await User.updateOne({ _id: req.user._id }, { $pull: { portfolio: { _id: req.params.itemId } } });
    if (!result.modifiedCount) return res.status(404).json({ message: 'Item not found' });
    res.json({ message: 'Removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── ADMIN ──────────────────────────────────────────────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    const { search } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, parseInt(req.query.limit) || 50);
    const query = {};
    if (search) {
      const rx = new RegExp(escapeRegex(String(search)), 'i');
      query.$or = [{ name: rx }, { email: rx }];
    }
    const [users, total] = await Promise.all([
      User.find(query).select(SELF_SELECT).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(query),
    ]);
    res.json({ users, total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.toggleUserBan = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isAdmin || user.role === 'admin')
      return res.status(403).json({ message: 'Cannot ban an admin' });

    user.isBanned = !user.isBanned;
    user.isActive = !user.isBanned;
    await user.save();

    res.json({ message: `User ${user.isBanned ? 'banned' : 'unbanned'}`, isBanned: user.isBanned, isActive: user.isActive });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.isAdmin || user.role === 'admin')
      return res.status(403).json({ message: 'Cannot delete an admin' });

    const id = user._id;
    await Promise.all([
      SwapRequest.deleteMany({ $or: [{ senderId: id }, { receiverId: id }] }),
      Session.deleteMany({ $or: [{ mentor: id }, { learner: id }] }),
      Message.deleteMany({ $or: [{ senderId: id }, { receiverId: id }] }),
      Notification.deleteMany({ $or: [{ recipient: id }, { sender: id }] }),
      Review.deleteMany({ $or: [{ reviewer: id }, { reviewee: id }] }),
      Achievement.deleteMany({ user: id }),
      ForumPost.deleteMany({ author: id }),
      User.updateMany({ bookmarks: id }, { $pull: { bookmarks: id } }),
    ]);
    await User.findByIdAndDelete(id);
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [
      totalUsers, activeUsers, bannedUsers,
      totalSwaps, acceptedSwaps, completedSwaps,
      totalSessions, completedSessions,
      xpData, profileViewsData,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true, isBanned: { $ne: true } }),
      User.countDocuments({ isBanned: true }),
      SwapRequest.countDocuments(),
      SwapRequest.countDocuments({ status: 'accepted' }),
      SwapRequest.countDocuments({ status: 'completed' }),
      Session.countDocuments(),
      Session.countDocuments({ status: 'completed' }),
      User.aggregate([{ $group: { _id: null, totalXP: { $sum: '$xp' } } }]),
      User.aggregate([{ $group: { _id: null, totalViews: { $sum: '$profileViews' } } }]),
    ]);

    res.json({
      totalUsers, activeUsers, bannedUsers,
      totalSwaps, acceptedSwaps, completedSwaps,
      totalSessions, completedSessions,
      totalXP: xpData[0]?.totalXP || 0,
      totalProfileViews: profileViewsData[0]?.totalViews || 0,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ── ANALYTICS ──────────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

exports.getAnalytics = async (req, res) => {
  try {
    const isAdmin = req.user.isAdmin || req.user.role === 'admin';
    const me = req.user._id;

    const [topSkillsRaw, mySwaps, mySessions, myUser] = await Promise.all([
      User.aggregate([
        { $match: { isActive: true, isBanned: { $ne: true } } },
        { $unwind: '$skillsOffered' },
        { $group: { _id: { $toLower: '$skillsOffered' }, label: { $first: '$skillsOffered' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      SwapRequest.find({ $or: [{ senderId: me }, { receiverId: me }] }).select('status'),
      Session.find({ $or: [{ mentor: me }, { learner: me }] }).select('status'),
      User.findById(me).select('xp level profileViews'),
    ]);

    const myCompletedSwaps = mySwaps.filter(s => s.status === 'completed').length;
    const myTotalSwaps = mySwaps.length;

    const result = {
      topSkills: topSkillsRaw.map(s => ({ label: s.label, value: s.count })),
      myStats: {
        profileViews: myUser?.profileViews || 0,
        swapRequests: myTotalSwaps,
        completedSwaps: myCompletedSwaps,
        successRate: myTotalSwaps > 0 ? Math.round((myCompletedSwaps / myTotalSwaps) * 100) : 0,
        sessionsCompleted: mySessions.filter(s => s.status === 'completed').length,
        xpEarned: myUser?.xp || 0,
        level: myUser?.level || 1,
      },
    };

    if (isAdmin) {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(startOfToday); startOfWeek.setDate(startOfToday.getDate() - 7);
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

      const [
        totalUsers, activeUsers, dailyUsers, weeklyUsers, monthlyUsers,
        totalSwaps, completedSwaps, pendingSwaps, totalSessions, completedSessions,
        xpAgg, viewsAgg, monthlyGrowthRaw,
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        User.countDocuments({ lastActiveDate: { $gte: startOfToday } }),
        User.countDocuments({ lastActiveDate: { $gte: startOfWeek } }),
        User.countDocuments({ lastActiveDate: { $gte: startOfMonth } }),
        SwapRequest.countDocuments(),
        SwapRequest.countDocuments({ status: 'completed' }),
        SwapRequest.countDocuments({ status: 'pending' }),
        Session.countDocuments(),
        Session.countDocuments({ status: 'completed' }),
        User.aggregate([{ $group: { _id: null, total: { $sum: '$xp' }, avg: { $avg: '$xp' } } }]),
        User.aggregate([{ $group: { _id: null, total: { $sum: '$profileViews' } } }]),
        User.aggregate([
          { $match: { createdAt: { $gte: sixMonthsAgo } } },
          { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
          { $sort: { '_id.year': 1, '_id.month': 1 } },
        ]),
      ]);

      Object.assign(result, {
        totalUsers, activeUsers, dailyUsers, weeklyUsers, monthlyUsers,
        totalSwaps, completedSwaps, pendingSwaps, totalSessions, completedSessions,
        totalXP: xpAgg[0]?.total || 0,
        avgXP: Math.round(xpAgg[0]?.avg || 0),
        totalProfileViews: viewsAgg[0]?.total || 0,
        monthlyGrowth: monthlyGrowthRaw.map(m => ({ label: MONTHS[m._id.month - 1], value: m.count })),
      });
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
