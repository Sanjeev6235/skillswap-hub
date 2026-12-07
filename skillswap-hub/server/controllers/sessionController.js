const mongoose = require('mongoose');
const Session = require('../models/Session');
const User = require('../models/User');
const { awardXP } = require('../utils/xpService');
const { notify } = require('../utils/notify');
const { evaluateBadges } = require('../utils/badgeService');
const { str } = require('../utils/sanitize');
const { v4: uuidv4 } = require('uuid');

const POPULATE = [
  { path: 'mentor', select: 'name profilePic' },
  { path: 'learner', select: 'name profilePic' },
];
const TYPES = ['video', 'chat', 'in-person'];
const OPEN_STATUSES = ['pending', 'upcoming', 'in-progress'];

exports.getSessions = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { $or: [{ mentor: req.user._id }, { learner: req.user._id }] };
    if (status) query.status = status;

    const sessions = await Session.find(query).populate(POPULATE).sort({ scheduledAt: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSession = async (req, res) => {
  try {
    const { mentorId } = req.body;
    const skill = str(req.body.skill, 100);
    if (!mentorId || !skill || !req.body.scheduledAt)
      return res.status(400).json({ message: 'mentorId, skill, and scheduledAt are required' });
    if (!mongoose.Types.ObjectId.isValid(mentorId))
      return res.status(400).json({ message: 'Invalid mentorId' });
    if (String(mentorId) === req.user._id.toString())
      return res.status(400).json({ message: 'Cannot book a session with yourself' });

    const mentor = await User.findById(mentorId).select('_id isActive isBanned');
    if (!mentor || !mentor.isActive || mentor.isBanned)
      return res.status(404).json({ message: 'Mentor not found' });

    const scheduledDate = new Date(req.body.scheduledAt);
    if (isNaN(scheduledDate)) return res.status(400).json({ message: 'Invalid date' });
    if (scheduledDate <= new Date())
      return res.status(400).json({ message: 'Scheduled time must be in the future' });

    const duration = [30, 45, 60, 90, 120].includes(Number(req.body.duration)) ? Number(req.body.duration) : 60;
    const type = TYPES.includes(req.body.type) ? req.body.type : 'video';

    const session = await Session.create({
      mentor: mentorId, learner: req.user._id, skill, scheduledAt: scheduledDate,
      duration, type, notes: str(req.body.notes, 1000), roomId: uuidv4(), status: 'upcoming',
    });
    await session.populate(POPULATE);

    await notify(req.app.get('io'), {
      recipient: mentorId, sender: req.user._id, type: 'session',
      title: 'New Session Booked',
      message: `${req.user.name} booked a ${skill} session with you for ${scheduledDate.toDateString()}`,
      link: '/sessions',
    });

    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const me = req.user._id.toString();
    if (![session.mentor.toString(), session.learner.toString()].includes(me))
      return res.status(403).json({ message: 'Not authorized' });
    if (['completed', 'cancelled'].includes(session.status))
      return res.status(400).json({ message: `Session is already ${session.status}` });

    const b = req.body;
    const updates = {};

    if (b.status !== undefined) {
      // cancelling goes through DELETE; completion is the only status change allowed here
      if (b.status !== 'completed' && b.status !== 'in-progress')
        return res.status(400).json({ message: 'Invalid status' });
      if (b.status === 'completed' && new Date(session.scheduledAt) > new Date())
        return res.status(400).json({ message: 'You can complete a session once it has started' });
      updates.status = b.status;
    }
    if (b.notes !== undefined) updates.notes = str(b.notes, 1000);
    if (b.feedback !== undefined) updates.feedback = str(b.feedback, 1000);
    if (b.rating !== undefined) {
      const r = Math.round(Number(b.rating));
      if (r < 1 || r > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5' });
      updates.rating = r;
    }
    if (b.scheduledAt !== undefined) {
      const d = new Date(b.scheduledAt);
      if (isNaN(d) || d <= new Date()) return res.status(400).json({ message: 'Scheduled time must be in the future' });
      updates.scheduledAt = d;
    }
    if (b.duration !== undefined && [30, 45, 60, 90, 120].includes(Number(b.duration))) updates.duration = Number(b.duration);
    if (b.type !== undefined && TYPES.includes(b.type)) updates.type = b.type;

    const updated = await Session.findByIdAndUpdate(req.params.id, updates, { new: true }).populate(POPULATE);

    if (updates.status === 'completed') {
      const io = req.app.get('io');
      await Promise.all([
        awardXP(session.mentor, 'session_completed', io),
        awardXP(session.learner, 'session_completed', io),
        User.updateMany({ _id: { $in: [session.mentor, session.learner] } }, { $inc: { totalSessions: 1 } }),
      ]);
      await Promise.all([evaluateBadges(session.mentor, io), evaluateBadges(session.learner, io)]);
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.cancelSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const me = req.user._id.toString();
    if (![session.mentor.toString(), session.learner.toString()].includes(me))
      return res.status(403).json({ message: 'Not authorized' });
    if (!OPEN_STATUSES.includes(session.status))
      return res.status(400).json({ message: `Cannot cancel a ${session.status} session` });

    session.status = 'cancelled';
    await session.save();

    const otherId = session.mentor.toString() === me ? session.learner : session.mentor;
    await notify(req.app.get('io'), {
      recipient: otherId, sender: req.user._id, type: 'session',
      title: 'Session Cancelled',
      message: `${req.user.name} cancelled the ${session.skill} session`,
      link: '/sessions',
    });

    res.json({ message: 'Session cancelled' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
