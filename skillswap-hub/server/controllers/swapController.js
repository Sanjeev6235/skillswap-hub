const SwapRequest = require('../models/SwapRequest');
const Review = require('../models/Review');
const User = require('../models/User');
const { awardXP } = require('../utils/xpService');
const { notify } = require('../utils/notify');
const { evaluateBadges } = require('../utils/badgeService');
const { recalcUserRating } = require('../utils/rating');
const { str } = require('../utils/sanitize');

const POPULATE = [
  { path: 'senderId', select: 'name profilePic experienceLevel' },
  { path: 'receiverId', select: 'name profilePic experienceLevel' },
];
const MAX_SWAP_XP_PER_DAY = 10; // swaps that award XP for "sent", per user per 24h

exports.sendSwapRequest = async (req, res) => {
  try {
    const { receiverId } = req.body;
    const skillOffered = str(req.body.skillOffered, 80);
    const skillRequested = str(req.body.skillRequested, 80);
    const message = str(req.body.message, 1000);

    if (!receiverId || !skillOffered || !skillRequested)
      return res.status(400).json({ message: 'receiverId, skillOffered and skillRequested are required' });
    if (!/^[a-f\d]{24}$/i.test(String(receiverId)))
      return res.status(400).json({ message: 'Invalid receiverId' });
    if (String(receiverId) === req.user._id.toString())
      return res.status(400).json({ message: 'Cannot send swap request to yourself' });

    const receiver = await User.findById(receiverId);
    if (!receiver || !receiver.isActive || receiver.isBanned)
      return res.status(404).json({ message: 'Receiver not found' });

    const existing = await SwapRequest.findOne({
      status: 'pending',
      $or: [
        { senderId: req.user._id, receiverId },
        { senderId: receiverId, receiverId: req.user._id },
      ],
    });
    if (existing)
      return res.status(400).json({ message: 'There is already a pending swap request between you two' });

    const swap = await SwapRequest.create({
      senderId: req.user._id, receiverId, skillOffered, skillRequested, message,
    });

    const io = req.app.get('io');
    const sentToday = await SwapRequest.countDocuments({
      senderId: req.user._id, createdAt: { $gte: new Date(Date.now() - 864e5) },
    });
    if (sentToday <= MAX_SWAP_XP_PER_DAY) await awardXP(req.user._id, 'swap_sent', io);

    await notify(io, {
      recipient: receiverId, sender: req.user._id, type: 'swap_request',
      title: 'New Swap Request',
      message: `${req.user.name} wants to swap "${skillOffered}" for "${skillRequested}"`,
      link: '/swaps',
    });

    const populated = await SwapRequest.findById(swap._id).populate(POPULATE);
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.acceptSwapRequest = async (req, res) => {
  try {
    const swap = await SwapRequest.findById(req.params.id);
    if (!swap) return res.status(404).json({ message: 'Swap not found' });
    if (swap.receiverId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
    if (swap.status !== 'pending')
      return res.status(400).json({ message: 'Swap is no longer pending' });

    swap.status = 'accepted';
    await swap.save();

    const io = req.app.get('io');
    await awardXP(req.user._id, 'swap_accepted', io);
    await awardXP(swap.senderId, 'swap_accepted', io);

    await notify(io, {
      recipient: swap.senderId, sender: req.user._id, type: 'swap_accepted',
      title: 'Swap Accepted! 🎉',
      message: `${req.user.name} accepted your swap request!`,
      link: `/chat/${req.user._id}`,
    });

    res.json(await SwapRequest.findById(swap._id).populate(POPULATE));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.rejectSwapRequest = async (req, res) => {
  try {
    const swap = await SwapRequest.findById(req.params.id);
    if (!swap) return res.status(404).json({ message: 'Swap not found' });
    if (swap.receiverId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorized' });
    if (swap.status !== 'pending')
      return res.status(400).json({ message: 'Swap is no longer pending' });

    swap.status = 'rejected';
    await swap.save();

    await notify(req.app.get('io'), {
      recipient: swap.senderId, sender: req.user._id, type: 'swap_rejected',
      title: 'Swap Declined',
      message: `${req.user.name} declined your swap request.`,
      link: '/swaps',
    });

    res.json({ message: 'Swap rejected', swap });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Sender withdraws a request that is still pending
exports.cancelSwapRequest = async (req, res) => {
  try {
    const swap = await SwapRequest.findById(req.params.id);
    if (!swap) return res.status(404).json({ message: 'Swap not found' });
    if (swap.senderId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Only the sender can cancel a request' });
    if (swap.status !== 'pending')
      return res.status(400).json({ message: 'Only pending requests can be cancelled' });

    swap.status = 'cancelled';
    await swap.save();

    await notify(req.app.get('io'), {
      recipient: swap.receiverId, sender: req.user._id, type: 'swap_cancelled',
      title: 'Swap Request Withdrawn',
      message: `${req.user.name} withdrew their swap request.`,
      link: '/swaps',
    });

    res.json({ message: 'Swap cancelled', swap });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.completeSwapRequest = async (req, res) => {
  try {
    const swap = await SwapRequest.findById(req.params.id);
    if (!swap) return res.status(404).json({ message: 'Swap not found' });

    const isParty = [swap.senderId.toString(), swap.receiverId.toString()]
      .includes(req.user._id.toString());
    if (!isParty) return res.status(403).json({ message: 'Not authorized' });
    if (swap.status !== 'accepted')
      return res.status(400).json({ message: 'Only accepted swaps can be completed' });

    swap.status = 'completed';
    await swap.save();

    const io = req.app.get('io');
    await awardXP(swap.senderId, 'swap_completed', io);
    await awardXP(swap.receiverId, 'swap_completed', io);
    await User.updateMany({ _id: { $in: [swap.senderId, swap.receiverId] } }, { $inc: { totalSwaps: 1 } });

    const otherUserId = swap.senderId.toString() === req.user._id.toString()
      ? swap.receiverId : swap.senderId;

    await notify(io, {
      recipient: otherUserId, sender: req.user._id, type: 'swap_completed',
      title: 'Swap Completed! ✅',
      message: `${req.user.name} marked your swap as completed. Don't forget to leave a rating!`,
      link: '/swaps',
    });

    await Promise.all([evaluateBadges(swap.senderId, io), evaluateBadges(swap.receiverId, io)]);

    res.json({ message: 'Swap marked as completed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSwaps = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { $or: [{ senderId: req.user._id }, { receiverId: req.user._id }] };
    if (status) query.status = status;

    const swaps = await SwapRequest.find(query).populate(POPULATE).sort({ createdAt: -1 });
    res.json(swaps);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.rateSwap = async (req, res) => {
  try {
    const rating = Math.round(Number(req.body.rating));
    const review = str(req.body.review, 1000);
    if (!rating || rating < 1 || rating > 5)
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });

    const swap = await SwapRequest.findById(req.params.id);
    if (!swap) return res.status(404).json({ message: 'Swap not found' });

    const me = req.user._id.toString();
    const isParty = [swap.senderId.toString(), swap.receiverId.toString()].includes(me);
    if (!isParty) return res.status(403).json({ message: 'Not authorized' });
    if (!['accepted', 'completed'].includes(swap.status))
      return res.status(400).json({ message: 'Can only rate accepted or completed swaps' });
    if ((swap.ratedBy || []).some(id => id.toString() === me))
      return res.status(400).json({ message: 'You have already rated this swap' });

    const targetId = swap.senderId.toString() === me ? swap.receiverId : swap.senderId;

    await Review.create({
      reviewer: req.user._id, reviewee: targetId, swap: swap._id,
      rating, comment: review,
      skillExchanged: swap.senderId.toString() === me ? swap.skillRequested : swap.skillOffered,
    });

    swap.rating = rating;
    swap.review = review;
    swap.ratedBy.push(req.user._id);
    await swap.save();

    await recalcUserRating(targetId);

    const io = req.app.get('io');
    await awardXP(req.user._id, 'review_given', io);
    await notify(io, {
      recipient: targetId, sender: req.user._id, type: 'rating',
      title: 'You received a new rating ⭐',
      message: `${req.user.name} rated your swap ${rating}/5.`,
      link: `/users/${targetId}`,
    });
    await evaluateBadges(targetId, io);

    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ message: 'You have already rated this swap' });
    res.status(500).json({ message: error.message });
  }
};
