const jwt = require('jsonwebtoken');
const User = require('../models/User');

// userId -> Set of socket ids (a user can have several tabs/devices open)
const connectedUsers = new Map();

const isId = (v) => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);

const initSocket = (io) => {
  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication error'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('name profilePic isBanned isActive');
      if (!user) return next(new Error('User not found'));
      if (user.isBanned || !user.isActive) return next(new Error('Account disabled'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();

    const sockets = connectedUsers.get(userId) || new Set();
    const firstConnection = sockets.size === 0;
    sockets.add(socket.id);
    connectedUsers.set(userId, sockets);

    // Personal room for targeted events (notifications, messages, xp)
    socket.join(`user:${userId}`);

    if (process.env.NODE_ENV !== 'production')
      console.log(`🔌 ${socket.user.name} connected | online users: ${connectedUsers.size}`);

    if (firstConnection) io.emit('user-online', { userId, name: socket.user.name });
    socket.emit('online-users', Array.from(connectedUsers.keys()));

    // ── TYPING INDICATORS ─────────────────────────────────
    // (messages themselves are persisted + delivered by POST /api/messages)
    socket.on('typing', ({ receiverId } = {}) => {
      if (!isId(receiverId)) return;
      io.to(`user:${receiverId}`).emit('user-typing', { senderId: userId, senderName: socket.user.name });
    });

    socket.on('stop-typing', ({ receiverId } = {}) => {
      if (!isId(receiverId)) return;
      io.to(`user:${receiverId}`).emit('user-stop-typing', { senderId: userId });
    });

    // ── VIDEO CALL SIGNALING (WebRTC) ─────────────────────
    socket.on('call-user', ({ targetUserId, offer, roomId } = {}) => {
      if (!isId(targetUserId)) return;
      io.to(`user:${targetUserId}`).emit('incoming-call', {
        from: userId, fromName: socket.user.name, fromAvatar: socket.user.profilePic, offer, roomId,
      });
    });
    socket.on('call-accepted', ({ targetUserId, answer } = {}) => {
      if (isId(targetUserId)) io.to(`user:${targetUserId}`).emit('call-accepted', { answer });
    });
    socket.on('call-rejected', ({ targetUserId } = {}) => {
      if (isId(targetUserId)) io.to(`user:${targetUserId}`).emit('call-rejected', { by: userId });
    });
    socket.on('ice-candidate', ({ targetUserId, candidate } = {}) => {
      if (isId(targetUserId)) io.to(`user:${targetUserId}`).emit('ice-candidate', { candidate, from: userId });
    });
    socket.on('end-call', ({ targetUserId } = {}) => {
      if (isId(targetUserId)) io.to(`user:${targetUserId}`).emit('call-ended', { by: userId });
    });

    // ── VIDEO ROOMS ───────────────────────────────────────
    socket.on('join-room', ({ roomId } = {}) => {
      if (typeof roomId !== 'string' || roomId.length > 100) return;
      socket.join(`room:${roomId}`);
      socket.to(`room:${roomId}`).emit('peer-joined', {
        userId, name: socket.user.name, avatar: socket.user.profilePic,
      });
    });
    socket.on('leave-room', ({ roomId } = {}) => {
      if (typeof roomId !== 'string') return;
      socket.leave(`room:${roomId}`);
      socket.to(`room:${roomId}`).emit('peer-left', { userId });
    });

    // ── DISCONNECT ────────────────────────────────────────
    socket.on('disconnect', () => {
      const set = connectedUsers.get(userId);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) {
          connectedUsers.delete(userId);
          io.emit('user-offline', { userId });
          User.findByIdAndUpdate(userId, { lastSeen: new Date() }).exec().catch(() => {});
        }
      }
    });
  });
};

module.exports = { initSocket, connectedUsers };
