const Notification = require('../models/Notification');

/**
 * Persist a notification and push the full document to the recipient's socket room.
 * Never throws – a failed notification must not break the main request.
 */
async function notify(io, { recipient, sender, type = 'system', title, message, link = '' }) {
  try {
    const doc = await Notification.create({ recipient, sender, type, title, message, link });
    const populated = await doc.populate('sender', 'name profilePic');
    if (io) io.to(`user:${recipient}`).emit('notification', populated);
    return populated;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

module.exports = { notify };
