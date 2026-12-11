const Notification = require('../models/Notification');
const User = require('../models/User');

async function notifyUser({ userId, ticketId = null, message, type = 'info' }) {
  if (!userId || !message) return null;
  return Notification.create({
    userId,
    ticketId,
    message,
    type,
  });
}

async function notifyAdmins({ ticketId = null, message, type = 'ticket_created', excludeUserId = null }) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  const targets = admins.filter(
    (admin) => !excludeUserId || String(admin._id) !== String(excludeUserId)
  );
  if (targets.length === 0) return [];

  const docs = targets.map((admin) => ({
    userId: admin._id,
    ticketId,
    message,
    type,
  }));
  return Notification.insertMany(docs);
}

module.exports = {
  notifyUser,
  notifyAdmins,
};
