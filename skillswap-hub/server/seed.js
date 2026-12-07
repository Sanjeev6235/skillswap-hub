/**
 * SkillSwap Hub — demo data seeder
 *
 *   node seed.js            add demo data (replaces previous demo data only)
 *   node seed.js --clear    wipe demo data and exit
 *
 * Only touches the demo accounts listed below (and data that belongs to them);
 * real users in the same database are never deleted.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');

const User = require('./models/User');
const SwapRequest = require('./models/SwapRequest');
const Session = require('./models/Session');
const Notification = require('./models/Notification');
const Message = require('./models/Message');
const Review = require('./models/Review');
const Achievement = require('./models/Achievement');
const ForumPost = require('./models/ForumPost');
const { recalcUserRating } = require('./utils/rating');
const { evaluateBadges } = require('./utils/badgeService');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/skillup';
const PASSWORD = 'password123';
const ADMIN_EMAIL = 'admin@skillswap.com';

const USERS = [
  { name: 'Priya Sharma',   email: 'priya@example.com',  level: 'Expert',       offered: ['React', 'TypeScript', 'Next.js'],        wanted: ['Machine Learning', 'Python'],        bio: 'Senior frontend engineer passionate about crafting delightful UIs and mentoring newcomers.' },
  { name: 'Arjun Mehta',    email: 'arjun@example.com',  level: 'Expert',       offered: ['Python', 'Machine Learning', 'FastAPI'],  wanted: ['React', 'Figma'],                    bio: 'ML engineer at a fintech startup. Love turning data into insight.' },
  { name: 'Sneha Patel',    email: 'sneha@example.com',  level: 'Intermediate', offered: ['Figma', 'UI/UX Design', 'Illustrator'],   wanted: ['React', 'Vue.js'],                   bio: 'Product designer with 4 years of experience in SaaS products.' },
  { name: 'Rahul Verma',    email: 'rahul@example.com',  level: 'Expert',       offered: ['Node.js', 'Express', 'MongoDB'],          wanted: ['Flutter', 'React Native'],           bio: 'Full-stack dev who loves building scalable APIs and clean architecture.' },
  { name: 'Ananya Singh',   email: 'ananya@example.com', level: 'Beginner',     offered: ['Public Speaking', 'Technical Writing'],   wanted: ['Python', 'Data Science'],            bio: 'Science communicator making tech accessible to everyone.' },
  { name: 'Karan Kapoor',   email: 'karan@example.com',  level: 'Intermediate', offered: ['Flutter', 'Dart', 'Firebase'],            wanted: ['Node.js', 'AWS'],                    bio: 'Mobile dev who ships apps users love. Currently exploring backend.' },
  { name: 'Divya Nair',     email: 'divya@example.com',  level: 'Expert',       offered: ['DevOps', 'Docker', 'Kubernetes'],         wanted: ['Machine Learning', 'Python'],        bio: 'DevOps engineer automating the world one pipeline at a time.' },
  { name: 'Rohan Gupta',    email: 'rohan@example.com',  level: 'Intermediate', offered: ['Vue.js', 'JavaScript', 'SQL'],            wanted: ['React', 'TypeScript', 'DevOps'],     bio: 'Frontend dev exploring fullstack. Big fan of clean code.' },
  { name: 'Kavya Reddy',    email: 'kavya@example.com',  level: 'Expert',       offered: ['AWS', 'Firebase', 'PostgreSQL'],          wanted: ['Flutter', 'Swift'],                  bio: 'Cloud architect building robust, scalable infrastructure.' },
  { name: 'Amit Joshi',     email: 'amit@example.com',   level: 'Beginner',     offered: ['Digital Marketing', 'SEO'],               wanted: ['React', 'Node.js', 'Python'],        bio: 'Growth marketer pivoting to tech. Excited to learn to code!' },
  { name: 'Meera Krishnan', email: 'meera@example.com',  level: 'Intermediate', offered: ['Java', 'Spring Boot', 'SQL'],             wanted: ['React', 'Figma'],                    bio: 'Backend engineer who loves Java but wants to grow towards full-stack.' },
  { name: 'Suresh Iyer',    email: 'suresh@example.com', level: 'Expert',       offered: ['Data Science', 'TensorFlow', 'Python'],   wanted: ['Public Speaking', 'Technical Writing'], bio: 'Data scientist with 6 years of experience in NLP and computer vision.' },
];
const XP = [800, 1200, 650, 1500, 120, 430, 2200, 380, 1800, 80, 550, 3000];
const ALL_EMAILS = [ADMIN_EMAIL, 'test@example.com', ...USERS.map(u => u.email)];

async function clearDemoData() {
  const ids = (await User.find({ email: { $in: ALL_EMAILS } }).select('_id')).map(u => u._id);
  if (!ids.length) return;
  await Promise.all([
    SwapRequest.deleteMany({ $or: [{ senderId: { $in: ids } }, { receiverId: { $in: ids } }] }),
    Session.deleteMany({ $or: [{ mentor: { $in: ids } }, { learner: { $in: ids } }] }),
    Message.deleteMany({ $or: [{ senderId: { $in: ids } }, { receiverId: { $in: ids } }] }),
    Notification.deleteMany({ $or: [{ recipient: { $in: ids } }, { sender: { $in: ids } }] }),
    Review.deleteMany({ $or: [{ reviewer: { $in: ids } }, { reviewee: { $in: ids } }] }),
    Achievement.deleteMany({ user: { $in: ids } }),
    ForumPost.deleteMany({ author: { $in: ids } }),
  ]);
  await User.deleteMany({ _id: { $in: ids } });
}

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  await clearDemoData();
  console.log('🗑  Removed previous demo data');
  if (process.argv.includes('--clear')) { await mongoose.disconnect(); return; }

  // NOTE: pass the PLAIN password – the User model hashes it in its pre-save hook.
  // (Pre-hashing here would double-hash it and make every demo login fail.)
  await User.create({
    name: 'Admin User', email: ADMIN_EMAIL, password: PASSWORD,
    isAdmin: true, role: 'admin', bio: 'Platform administrator',
    skillsOffered: ['Platform Management'], xp: 5000, level: 7, lastActiveDate: new Date(),
  });
  console.log(`👑 Admin: ${ADMIN_EMAIL} / ${PASSWORD}`);

  const users = [];
  for (let i = 0; i < USERS.length; i++) {
    const u = USERS[i];
    const doc = new User({
      name: u.name, email: u.email, password: PASSWORD, bio: u.bio,
      skillsOffered: u.offered, skillsWanted: u.wanted, experienceLevel: u.level,
      xp: XP[i], isActive: true,
      location: ['Bengaluru', 'Mumbai', 'Pune', 'Delhi', 'Chennai', 'Hyderabad'][i % 6] + ', India',
      availability: ['Online', 'Flexible', 'Offline'][i % 3],
      profileViews: 10 + i * 13,
      xpHistory: [{ amount: 50, reason: 'register' }, { amount: 100, reason: 'profile_complete' }],
      lastActiveDate: new Date(Date.now() - i * 36e5 * 6),
    });
    doc.level = doc.computeLevel();
    await doc.save();
    users.push(doc);
  }
  console.log(`👥 Created ${users.length} users`);

  // ── Swaps ──
  const swapPairs = [
    [0, 1, 'React', 'Python', 'completed'],
    [1, 2, 'Machine Learning', 'Figma', 'accepted'],
    [2, 3, 'Figma', 'Node.js', 'pending'],
    [3, 4, 'Node.js', 'Public Speaking', 'accepted'],
    [0, 5, 'React', 'Flutter', 'pending'],
    [5, 6, 'Flutter', 'DevOps', 'completed'],
    [6, 7, 'DevOps', 'Vue.js', 'accepted'],
    [7, 8, 'JavaScript', 'AWS', 'pending'],
    [8, 9, 'AWS', 'Digital Marketing', 'completed'],
    [9, 10, 'SEO', 'Java', 'rejected'],
    [10, 11, 'Java', 'Data Science', 'pending'],
    [11, 0, 'Python', 'TypeScript', 'accepted'],
  ];
  const swaps = [];
  for (const [si, ri, so, sr, status] of swapPairs) {
    swaps.push(await SwapRequest.create({
      senderId: users[si]._id, receiverId: users[ri]._id,
      skillOffered: so, skillRequested: sr, status,
      message: `Hey! I'd love to swap ${so} knowledge for ${sr}. Let me know if you're interested!`,
    }));
  }
  console.log(`🤝 Created ${swaps.length} swap requests`);

  // ── Reviews for completed swaps (both directions) → real ratings ──
  const comments = ['Great collaboration, very patient teacher!', 'Learned a ton in a short time.', 'Clear explanations and well prepared.'];
  let n = 0;
  for (const swap of swaps.filter(s => s.status === 'completed')) {
    for (const [reviewer, reviewee] of [[swap.senderId, swap.receiverId], [swap.receiverId, swap.senderId]]) {
      await Review.create({
        reviewer, reviewee, swap: swap._id, rating: 4 + (n % 2), comment: comments[n % comments.length],
        skillExchanged: swap.skillOffered,
      });
      swap.ratedBy.push(reviewer); n++;
    }
    await swap.save();
    await User.updateMany({ _id: { $in: [swap.senderId, swap.receiverId] } }, { $inc: { totalSwaps: 1 } });
  }
  for (const u of users) await recalcUserRating(u._id);

  // ── Messages between accepted/completed partners ──
  const chat = [
    ['Hi! Excited to start our swap 🙌', 'Same here! When are you free this week?'],
    ['I can do Thursday evening.', 'Perfect, Thursday 7pm works for me.'],
  ];
  for (const swap of swaps.filter(s => ['accepted', 'completed'].includes(s.status))) {
    const [a, b] = [swap.senderId, swap.receiverId];
    const lines = chat[Math.floor(Math.random() * chat.length)];
    let t = Date.now() - 36e5 * 5;
    for (let i = 0; i < lines.length; i++) {
      const m = await Message.create({ senderId: i % 2 ? b : a, receiverId: i % 2 ? a : b, message: lines[i], isRead: i === 0 });
      await Message.collection.updateOne({ _id: m._id }, { $set: { createdAt: new Date(t += 6e5) } }); // bypass immutable createdAt
    }
  }

  // ── Sessions ──
  const now = new Date();
  const sessionData = [
    [0, 1, 'React Hooks Deep Dive', -3, 90, 'completed'],
    [1, 2, 'Python for ML', -7, 60, 'completed'],
    [2, 3, 'Figma Advanced', 2, 60, 'upcoming'],
    [3, 4, 'Node.js REST APIs', 5, 90, 'upcoming'],
    [4, 5, 'Public Speaking Basics', -1, 60, 'completed'],
    [5, 6, 'Firebase Integration', 3, 45, 'upcoming'],
  ];
  for (const [mi, li, skill, dayOffset, duration, status] of sessionData) {
    const scheduledAt = new Date(now);
    scheduledAt.setDate(now.getDate() + dayOffset);
    scheduledAt.setHours(10 + ((mi + li) % 8), 0, 0, 0);
    await Session.create({
      mentor: users[mi]._id, learner: users[li]._id, skill, scheduledAt, duration, status,
      type: 'video', roomId: crypto.randomUUID(),
    });
    if (status === 'completed') await User.updateMany({ _id: { $in: [users[mi]._id, users[li]._id] } }, { $inc: { totalSessions: 1 } });
  }

  // ── Forum ──
  const posts = [
    { a: 1, c: 'Career',   t: 'How I learned 3 new skills in 6 months through exchanges', b: 'A few months ago I joined SkillSwap not knowing what to expect.\n\n1. Start with what you know deeply – offer very specific help.\n2. Be specific about what you want to learn.\n3. Consistency beats intensity: two 1-hour sessions a week beat one 4-hour marathon.\n\nWhat skills are you looking to exchange?', tags: ['Motivation', 'Tips'], pinned: true },
    { a: 0, c: 'Tech',     t: 'Best resources for learning TypeScript generics?', b: 'I keep getting stuck on conditional types and mapped types. What helped you finally click? Happy to swap React tips for guidance.', tags: ['TypeScript', 'Learning'] },
    { a: 2, c: 'Design',   t: 'Figma auto-layout tips that saved me hours', b: 'Nested auto-layout + min/max width constraints solved 90% of my responsive headaches. Ask me anything about component variants!', tags: ['Figma', 'Design'] },
    { a: 6, c: 'Projects', t: 'Looking for a teammate: open-source CI dashboard', b: 'Building a small dashboard that visualises pipeline health. Need someone comfortable with React + charts. DevOps mentoring in return.', tags: ['OpenSource', 'DevOps'] },
    { a: 4, c: 'Help',     t: 'How do you prepare for your first mentoring session?', b: 'I have my first session tomorrow and I am nervous! Any checklist you use before and during a session?', tags: ['Mentoring'] },
    { a: 8, c: 'Resources', t: 'Free AWS learning path (curated)', b: 'Start with the Cloud Practitioner material, then build a static site on S3 + CloudFront, then add Lambda. Do the labs, not just the videos.', tags: ['AWS', 'Cloud'] },
  ];
  for (const p of posts) {
    const likers = users.slice(0, 2 + (p.a % 5)).map(u => u._id);
    const post = await ForumPost.create({
      title: p.t, body: p.b, category: p.c, tags: p.tags, author: users[p.a]._id, isPinned: !!p.pinned,
      likedBy: likers, likes: likers.length, views: 40 + p.a * 17,
      comments: [{ author: users[(p.a + 1) % users.length]._id, body: 'Great post – thanks for sharing!' }],
      commentCount: 1,
    });
    void post;
  }

  // ── Welcome notifications ──
  for (const u of users) {
    await Notification.create({
      recipient: u._id, type: 'system', title: 'Welcome to SkillSwap Hub! 🎉',
      message: 'Your account is set up. Complete your profile to earn XP and start connecting!', link: '/profile/edit',
    });
  }

  // ── Badges ──
  for (const u of users) await evaluateBadges(u._id);

  console.log('\n✅ Seed complete!\n');
  console.log(`🔑 Admin: ${ADMIN_EMAIL} / ${PASSWORD}`);
  console.log(`🔑 User:  priya@example.com / ${PASSWORD}   (all demo users share this password)\n`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('❌ Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
