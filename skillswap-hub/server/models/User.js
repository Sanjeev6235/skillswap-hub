const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// XP thresholds: level N requires cumulative XP
const XP_LEVELS = [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7500];

const xpHistorySchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  reason: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const portfolioItemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  desc: { type: String, default: '', maxlength: 1000 },
  type: { type: String, enum: ['project', 'certificate', 'resume', 'link'], default: 'project' },
  url: { type: String, default: '', maxlength: 500 },
  tags: [{ type: String, trim: true, maxlength: 40 }],
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  bio: { type: String, default: '', maxlength: 1000 },
  profilePic: { type: String, default: '' },
  skillsOffered: [{ type: String, trim: true }],
  skillsWanted: [{ type: String, trim: true }],
  experienceLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Expert'],
    default: 'Beginner'
  },

  // Profile extras
  location: { type: String, default: '' },
  availability: { type: String, enum: ['Online', 'Offline', 'Flexible'], default: 'Flexible' },
  languages: [String],
  github: String,
  linkedin: String,
  website: String,
  timezone: String,

  // Gamification
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  badges: [String],
  streak: { type: Number, default: 0 },
  lastActiveDate: Date,
  xpHistory: [xpHistorySchema],

  // Stats
  role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user' },
  isAdmin: { type: Boolean, default: false },  // kept for backwards compat
  isActive: { type: Boolean, default: true },
  isBanned: { type: Boolean, default: false },
  isVerified: { type: Boolean, default: false },
  rating: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  totalSwaps: { type: Number, default: 0 },
  totalSessions: { type: Number, default: 0 },
  profileViews: { type: Number, default: 0 },

  // Portfolio
  portfolio: [portfolioItemSchema],

  // Social
  bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  lastSeen: { type: Date, default: Date.now },

  // Auth
  googleId: String,
  emailVerificationToken: String,
  emailVerified: { type: Boolean, default: false },
  passwordResetToken: String,
  passwordResetExpires: Date,
  refreshToken: String,
}, { timestamps: true });

userSchema.index({ name: 'text', bio: 'text', skillsOffered: 'text', skillsWanted: 'text' });
userSchema.index({ xp: -1 });
userSchema.index({ isActive: 1, isBanned: 1 });
userSchema.index({ createdAt: -1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  delete obj.emailVerificationToken;
  delete obj.passwordResetToken;
  return obj;
};

// Compute level from XP
userSchema.methods.computeLevel = function () {
  let lvl = 1;
  for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
    if (this.xp >= XP_LEVELS[i]) { lvl = i + 1; break; }
  }
  return Math.min(lvl, XP_LEVELS.length);
};

userSchema.statics.XP_LEVELS = XP_LEVELS;

module.exports = mongoose.model('User', userSchema);
