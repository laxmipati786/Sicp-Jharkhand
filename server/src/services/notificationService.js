const Notification = require('../models/Notification');
const User = require('../models/User');

// notify([userId, ...], 'text', '/link')
exports.notify = async (userIds, message, link) => {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, message, link })));
};

// notifyRoles(['admin','government'], 'text', '/link')
exports.notifyRoles = async (roles, message, link) => {
  const users = await User.find({ role: { $in: roles } }).select('_id');
  return exports.notify(users.map((u) => u._id), message, link);
};
