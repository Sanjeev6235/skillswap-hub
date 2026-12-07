const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { awardXP } = require('../utils/xpService');
const { cleanList, str } = require('../utils/sanitize');
const { SELF_SELECT } = require('../utils/userFields');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LEVELS = ['Beginner', 'Intermediate', 'Expert'];

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '30d' });

exports.register = async (req, res) => {
  try {
    const name = str(req.body.name, 80);
    const email = str(req.body.email, 200).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || !email || !password)
      return res.status(400).json({ message: 'Please provide name, email, and password' });
    if (!EMAIL_RE.test(email))
      return res.status(400).json({ message: 'Please provide a valid email address' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (password.length > 128)
      return res.status(400).json({ message: 'Password is too long' });

    if (await User.findOne({ email }))
      return res.status(400).json({ message: 'Email already registered' });

    const skillsOffered = cleanList(req.body.skillsOffered);
    const skillsWanted = cleanList(req.body.skillsWanted);
    const experienceLevel = LEVELS.includes(req.body.experienceLevel) ? req.body.experienceLevel : 'Beginner';

    const user = await User.create({
      name, email, password,
      bio: str(req.body.bio, 1000),
      skillsOffered, skillsWanted, experienceLevel,
      lastActiveDate: new Date(),
    });

    const io = req.app.get('io');
    await awardXP(user._id, 'register', io);
    const skillCount = Math.min(skillsOffered.length + skillsWanted.length, 5);
    if (skillCount > 0) await awardXP(user._id, 'skill_added', io, 20 * skillCount);

    const updated = await User.findById(user._id).select(SELF_SELECT);
    res.status(201).json({ token: generateToken(user._id), user: updated });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'Email already registered' });
    res.status(500).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const email = str(req.body.email, 200).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!email || !password)
      return res.status(400).json({ message: 'Please provide email and password' });

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid credentials' });

    if (!user.isActive || user.isBanned)
      return res.status(403).json({ message: 'Account has been deactivated or banned' });

    const now = new Date();
    const lastActive = user.lastActiveDate;
    const isNewDay = !lastActive || lastActive.toDateString() !== now.toDateString();

    const io = req.app.get('io');
    if (isNewDay) await awardXP(user._id, 'daily_login', io);

    await User.findByIdAndUpdate(user._id, {
      lastSeen: now,
      ...(isNewDay && { lastActiveDate: now }),
    });

    const updated = await User.findById(user._id).select(SELF_SELECT);
    res.json({ token: generateToken(user._id), user: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(SELF_SELECT);
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
