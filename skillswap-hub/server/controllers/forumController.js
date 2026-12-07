const ForumPost = require('../models/ForumPost');
const { awardXP } = require('../utils/xpService');
const { evaluateBadges } = require('../utils/badgeService');
const { cleanList, str } = require('../utils/sanitize');
const escapeRegex = require('../utils/escapeRegex');

const CATEGORIES = ['General', 'Tech', 'Design', 'Career', 'Projects', 'Help', 'Resources'];
const MAX_POSTS_PER_DAY = 5;

const isAdmin = (u) => u.isAdmin || u.role === 'admin' || u.role === 'moderator';

// Shape a post for the client; `liked` is relative to the current user
const shape = (post, userId) => {
  const obj = post.toObject ? post.toObject() : post;
  const liked = (obj.likedBy || []).some(id => id.toString() === userId.toString());
  delete obj.likedBy;
  return { ...obj, liked };
};

exports.getPosts = async (req, res) => {
  try {
    const { category, search, sort = 'latest' } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);

    const query = {};
    if (category && category !== 'All' && CATEGORIES.includes(category)) query.category = category;
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = [{ title: rx }, { body: rx }, { tags: rx }];
    }

    const sortOpts = sort === 'popular'
      ? { isPinned: -1, likes: -1, createdAt: -1 }
      : { isPinned: -1, createdAt: -1 };

    const posts = await ForumPost.find(query)
      .populate('author', 'name profilePic')
      .sort(sortOpts).skip((page - 1) * limit).limit(limit)
      .select('-comments');

    res.json(posts.map(p => shape(p, req.user._id)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getPost = async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true })
      .populate('author', 'name profilePic')
      .populate('comments.author', 'name profilePic');
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(shape(post, req.user._id));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPost = async (req, res) => {
  try {
    const title = str(req.body.title, 200);
    const body = str(req.body.body, 10000);
    if (!title || !body) return res.status(400).json({ message: 'Title and content are required' });
    const category = CATEGORIES.includes(req.body.category) ? req.body.category : 'General';
    const tags = cleanList(
      Array.isArray(req.body.tags) ? req.body.tags : String(req.body.tags || '').split(','),
      { max: 6, maxLen: 24 }
    );

    const todayCount = await ForumPost.countDocuments({
      author: req.user._id, createdAt: { $gte: new Date(Date.now() - 864e5) },
    });
    if (todayCount >= MAX_POSTS_PER_DAY)
      return res.status(429).json({ message: `You can publish up to ${MAX_POSTS_PER_DAY} posts per day` });

    const post = await ForumPost.create({ title, body, category, tags, author: req.user._id });
    await post.populate('author', 'name profilePic');

    const io = req.app.get('io');
    await awardXP(req.user._id, 'forum_post', io);
    await evaluateBadges(req.user._id, io);

    res.status(201).json(shape(post, req.user._id));
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
    res.status(500).json({ message: err.message });
  }
};

// Toggle like – one like per user
exports.likePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id).select('likedBy likes');
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const uid = req.user._id.toString();
    const liked = post.likedBy.some(id => id.toString() === uid);
    if (liked) post.likedBy.pull(req.user._id);
    else post.likedBy.push(req.user._id);
    post.likes = post.likedBy.length;
    await post.save();

    res.json({ likes: post.likes, liked: !liked });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addComment = async (req, res) => {
  try {
    const body = str(req.body.body, 2000);
    if (!body) return res.status(400).json({ message: 'Comment cannot be empty' });

    const post = await ForumPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.isLocked) return res.status(403).json({ message: 'This post is locked' });

    post.comments.push({ author: req.user._id, body });
    post.commentCount = post.comments.length;
    await post.save();
    await post.populate('comments.author', 'name profilePic');

    res.status(201).json(post.comments[post.comments.length - 1]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString() && !isAdmin(req.user))
      return res.status(403).json({ message: 'Not authorized' });
    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.author.toString() !== req.user._id.toString() && !isAdmin(req.user))
      return res.status(403).json({ message: 'Not authorized' });
    comment.deleteOne();
    post.commentCount = post.comments.length;
    await post.save();
    res.json({ message: 'Comment deleted', commentCount: post.commentCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
