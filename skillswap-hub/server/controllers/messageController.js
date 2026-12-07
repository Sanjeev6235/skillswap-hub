const mongoose = require('mongoose');
const Message = require('../models/Message');
const SwapRequest = require('../models/SwapRequest');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { str } = require('../utils/sanitize');
const { notify } = require('../utils/notify');

const CHAT_STATUSES = ['accepted', 'completed'];

const haveSwap = (a, b) => SwapRequest.exists({
  status: { $in: CHAT_STATUSES },
  $or: [{ senderId: a, receiverId: b }, { senderId: b, receiverId: a }],
});

exports.getMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = Math.min(500, parseInt(req.query.limit) || 200);

    // Newest `limit` messages, returned oldest → newest
    const messages = (await Message.find({
      $or: [
        { senderId: req.user._id, receiverId: userId },
        { senderId: userId, receiverId: req.user._id },
      ],
    }).sort({ createdAt: -1 }).limit(limit)).reverse();

    await Message.updateMany(
      { senderId: userId, receiverId: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { receiverId } = req.body;
    const message = str(req.body.message, 2000);
    if (!receiverId || !message)
      return res.status(400).json({ message: 'Missing required fields' });
    if (!mongoose.Types.ObjectId.isValid(receiverId))
      return res.status(400).json({ message: 'Invalid receiverId' });
    if (String(receiverId) === req.user._id.toString())
      return res.status(400).json({ message: 'You cannot message yourself' });

    const receiver = await User.findById(receiverId).select('_id isActive isBanned');
    if (!receiver || !receiver.isActive || receiver.isBanned)
      return res.status(404).json({ message: 'User not found' });

    if (!(await haveSwap(req.user._id, receiverId)))
      return res.status(403).json({ message: 'No accepted swap with this user' });

    const msg = await Message.create({ senderId: req.user._id, receiverId, message });

    const io = req.app.get('io');
    if (io) io.to(`user:${receiverId}`).emit('new-message', msg);

    // Keep a single rolling unread "message" notification per sender (avoids spamming the bell)
    const preview = message.length > 60 ? `${message.slice(0, 60)}...` : message;
    await Notification.deleteMany({ recipient: receiverId, sender: req.user._id, type: 'message', isRead: false });
    await notify(io, {
      recipient: receiverId, sender: req.user._id, type: 'message',
      title: `New message from ${req.user.name}`, message: preview, link: `/chat/${req.user._id}`,
    });

    res.status(201).json(msg);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getConversations = async (req, res) => {
  try {
    const me = req.user._id;

    // Last message + unread count per partner
    const groups = await Message.aggregate([
      { $match: { $or: [{ senderId: me }, { receiverId: me }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: { $cond: [{ $eq: ['$senderId', me] }, '$receiverId', '$senderId'] },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: { $cond: [{ $and: [{ $eq: ['$receiverId', me] }, { $eq: ['$isRead', false] }] }, 1, 0] },
          },
        },
      },
    ]);

    // Partners with an accepted/completed swap but no messages yet
    const swaps = await SwapRequest.find({
      status: { $in: CHAT_STATUSES },
      $or: [{ senderId: me }, { receiverId: me }],
    }).select('senderId receiverId updatedAt').lean();

    const byPartner = new Map(groups.map(g => [g._id.toString(), g]));
    for (const s of swaps) {
      const pid = (s.senderId.toString() === me.toString() ? s.receiverId : s.senderId).toString();
      if (!byPartner.has(pid)) byPartner.set(pid, { _id: s.senderId.toString() === me.toString() ? s.receiverId : s.senderId, lastMessage: null, unreadCount: 0, sortDate: s.updatedAt });
    }

    const partners = await User.find({ _id: { $in: [...byPartner.keys()] }, isActive: true, isBanned: { $ne: true } })
      .select('name profilePic lastSeen').lean();

    const conversations = partners.map(p => {
      const g = byPartner.get(p._id.toString());
      return { partner: p, lastMessage: g.lastMessage, unreadCount: g.unreadCount, _sort: g.lastMessage?.createdAt || g.sortDate };
    }).sort((a, b) => new Date(b._sort) - new Date(a._sort));

    res.json(conversations.map(({ _sort, ...c }) => c));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
