const mongoose = require('mongoose');
const Review = require('../models/Review');
const SwapRequest = require('../models/SwapRequest');
const User = require('../models/User');
const { recalcUserRating } = require('../utils/rating');
const { awardXP } = require('../utils/xpService');
const { notify } = require('../utils/notify');
const { evaluateBadges } = require('../utils/badgeService');
const { str } = require('../utils/sanitize');

// POST /api/reviews  { revieweeId, rating, comment, swapId? }
// A review must be backed by an accepted/completed swap between the two users,
// and each swap can be reviewed once per reviewer.
exports.createReview = async (req, res) => {
  try {
    const { revieweeId, swapId } = req.body;
    const rating = Math.round(Number(req.body.rating));
    const comment = str(req.body.comment, 1000);
    const me = req.user._id;

    if (!revieweeId || !mongoose.Types.ObjectId.isValid(revieweeId))
      return res.status(400).json({ message: 'Invalid reviewee' });
    if (String(revieweeId) === me.toString())
      return res.status(400).json({ message: 'Cannot review yourself' });
    if (!rating || rating < 1 || rating > 5)
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    if (!(await User.exists({ _id: revieweeId })))
      return res.status(404).json({ message: 'User not found' });

    const swapFilter = {
      status: { $in: ['accepted', 'completed'] },
      $or: [{ senderId: me, receiverId: revieweeId }, { senderId: revieweeId, receiverId: me }],
    };
    if (swapId) swapFilter._id = swapId;
    const swaps = await SwapRequest.find(swapFilter).select('_id skillOffered skillRequested senderId');
    if (!swaps.length)
      return res.status(403).json({ message: 'You can review someone after a swap together' });

    const reviewed = new Set((await Review.find({ reviewer: me, swap: { $in: swaps.map(s => s._id) } }).select('swap'))
      .map(r => r.swap.toString()));
    const swap = swaps.find(s => !reviewed.has(s._id.toString()));
    if (!swap) return res.status(400).json({ message: 'You have already reviewed this user for your swap' });

    const review = await Review.create({
      reviewer: me, reviewee: revieweeId, swap: swap._id, rating, comment,
      skillExchanged: swap.senderId.toString() === me.toString() ? swap.skillRequested : swap.skillOffered,
    });
    await SwapRequest.updateOne({ _id: swap._id }, { $addToSet: { ratedBy: me } });
    await recalcUserRating(revieweeId);

    const io = req.app.get('io');
    await awardXP(me, 'review_given', io);
    await notify(io, {
      recipient: revieweeId, sender: me, type: 'rating',
      title: 'You received a new review ⭐',
      message: `${req.user.name} left you a ${rating}/5 review.`,
      link: `/users/${revieweeId}`,
    });
    await evaluateBadges(revieweeId, io);

    await review.populate('reviewer', 'name profilePic');
    res.status(201).json(review);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'You have already reviewed this swap' });
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reviews/user/:userId
exports.getUserReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate('reviewer', 'name profilePic')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reviews/can-review/:userId -> whether the current user may leave a review
exports.canReview = async (req, res) => {
  try {
    const me = req.user._id;
    const other = req.params.userId;
    const swaps = await SwapRequest.find({
      status: { $in: ['accepted', 'completed'] },
      $or: [{ senderId: me, receiverId: other }, { senderId: other, receiverId: me }],
    }).select('_id');
    if (!swaps.length) return res.json({ canReview: false, reason: 'no_swap' });
    const done = await Review.countDocuments({ reviewer: me, swap: { $in: swaps.map(s => s._id) } });
    res.json({ canReview: done < swaps.length, reason: done < swaps.length ? null : 'already_reviewed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
