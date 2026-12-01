const Notification = require('../models/Notification');
const Problem = require('../models/Problem');
const Project = require('../models/Project');
const Partnership = require('../models/Partnership');
const User = require('../models/User');

// ---- notifications ----
exports.listNotifications = async (req, res, next) => {
  try {
    const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const unread = await Notification.countDocuments({ user: req.user._id, isRead: false });
    res.json({ items, unread });
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { isRead: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

// ---- users (for the "assign university" dropdown) ----
exports.listUsers = async (req, res, next) => {
  try {
    const filter = req.query.role ? { role: req.query.role } : {};
    res.json(await User.find(filter).select('name organization district expertise role'));
  } catch (err) {
    next(err);
  }
};

// ---- analytics (stage 6) ----
const count = (field) => [
  { $group: { _id: field, value: { $sum: 1 } } },
  { $project: { _id: 0, name: { $ifNull: ['$_id', 'Unknown'] }, value: 1 } },
  { $sort: { value: -1 } },
];

exports.summary = async (req, res, next) => {
  try {
    const [byStatus, byDomain, byDistrict, projects, partners, ipAgg, roles, totalProblems] = await Promise.all([
      Problem.aggregate(count('$status')),
      Problem.aggregate(count('$domain')),
      Problem.aggregate([...count('$location.district'), { $limit: 10 }]),
      Project.aggregate(count('$status')),
      Partnership.aggregate([{ $match: { status: 'accepted' } }, ...count('$type')]),
      Project.aggregate([{ $unwind: '$ip' }, ...count('$ip.type')]),
      User.aggregate(count('$role')),
      Problem.countDocuments(),
    ]);

    const get = (arr, name) => (arr.find((x) => x.name === name) || { value: 0 }).value;
    res.json({
      totalProblems,
      byStatus, byDomain, byDistrict,
      projects: { active: get(projects, 'active'), completed: get(projects, 'completed') },
      partners,
      ip: ipAgg,
      participants: {
        universities: get(roles, 'university'),
        industries: get(roles, 'industry'),
        citizens: get(roles, 'citizen'),
      },
      solved: get(byStatus, 'completed'),
    });
  } catch (err) {
    next(err);
  }
};
