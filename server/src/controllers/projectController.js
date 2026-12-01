// Stages 4, 5 and 7: projects, milestones, industry partnerships, chat
const Project = require('../models/Project');
const Problem = require('../models/Problem');
const Partnership = require('../models/Partnership');
const Message = require('../models/Message');
const { notify, notifyRoles } = require('../services/notificationService');

const isStaff = (u) => ['admin', 'government'].includes(u.role);
const same = (a, b) => String(a && a._id ? a._id : a) === String(b && b._id ? b._id : b);

async function canAccess(user, project) {
  if (isStaff(user) || user.role === 'industry') return true;
  if (user.role === 'university') return same(project.university, user._id);
  if (user.role === 'citizen') {
    const p = project.problem && project.problem.submittedBy ? project.problem : await Problem.findById(project.problem);
    return p && same(p.submittedBy, user._id);
  }
  return false;
}

async function load(req, res) {
  const project = await Project.findById(req.params.id)
    .populate('problem', 'title domain submittedBy location status')
    .populate('university', 'name organization')
    .populate('team');
  if (!project) {
    res.status(404).json({ message: 'Project not found.' });
    return null;
  }
  if (!(await canAccess(req.user, project))) {
    res.status(403).json({ message: 'You do not have access to this project.' });
    return null;
  }
  return project;
}

// everyone who should hear about a project update
async function participants(project) {
  const accepted = await Partnership.find({ project: project._id, status: 'accepted' }).select('partner');
  return [project.university, project.problem.submittedBy, ...accepted.map((p) => p.partner)];
}

exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.problem) filter.problem = req.query.problem;
    if (req.user.role === 'university') filter.university = req.user._id;
    if (req.user.role === 'citizen') {
      const mine = await Problem.find({ submittedBy: req.user._id }).select('_id');
      filter.problem = { $in: mine.map((p) => p._id) };
    }
    const projects = await Project.find(filter)
      .populate('problem', 'title domain location')
      .populate('university', 'name organization')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    const partnerships = await Partnership.find({ project: project._id }).populate('partner', 'name organization');
    res.json({ project, partnerships });
  } catch (err) {
    next(err);
  }
};

exports.addMilestone = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    if (!same(project.university, req.user._id)) return res.status(403).json({ message: 'Only the project university can add milestones.' });
    if (!req.body.title) return res.status(400).json({ message: 'Milestone title is required.' });

    const { title, kind, dueDate, deliverable } = req.body;
    project.milestones.push({ title, kind, dueDate: dueDate || undefined, deliverable });
    await project.save();
    res.status(201).json(project.milestones);
  } catch (err) {
    next(err);
  }
};

exports.updateMilestone = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    const ms = project.milestones.id(req.params.mid);
    if (!ms) return res.status(404).json({ message: 'Milestone not found.' });

    const { status } = req.body;
    const uniAllowed = ['in_progress', 'submitted'];
    const staffAllowed = ['approved', 'rejected'];
    const ok =
      (same(project.university, req.user._id) && uniAllowed.includes(status)) ||
      (isStaff(req.user) && staffAllowed.includes(status));
    if (!ok) return res.status(403).json({ message: 'You cannot set this status.' });

    ms.status = status;
    await project.save();

    const link = `/projects/${project._id}`;
    if (status === 'submitted') await notifyRoles(['admin', 'government'], `Milestone "${ms.title}" is ready for approval.`, link);
    else if (staffAllowed.includes(status)) await notify([project.university], `Milestone "${ms.title}" was ${status}.`, link);
    res.json(project.milestones);
  } catch (err) {
    next(err);
  }
};

exports.addIp = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    if (!same(project.university, req.user._id)) return res.status(403).json({ message: 'Only the project university can add outcomes.' });
    const { type, title } = req.body;
    if (!['patent', 'startup', 'paper', 'other'].includes(type) || !title) return res.status(400).json({ message: 'Choose a type and enter a title.' });

    project.ip.push({ type, title });
    await project.save();
    res.status(201).json(project.ip);
  } catch (err) {
    next(err);
  }
};

exports.complete = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    const allDone = project.milestones.length > 1 && project.milestones.every((m) => m.status === 'approved');
    if (!allDone) return res.status(400).json({ message: 'Every milestone must be approved, and the university must add at least one besides the first.' });

    project.status = 'completed';
    await project.save();
    await Problem.findByIdAndUpdate(project.problem._id, { status: 'completed' });
    await notify(await participants(project), `Project "${project.problem.title}" is complete.`, `/projects/${project._id}`);
    res.json(project);
  } catch (err) {
    next(err);
  }
};

// ---- industry partnerships (stage 4) ----
exports.offerSupport = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    const { type, details, amount } = req.body;
    if (!type) return res.status(400).json({ message: 'Choose a type of support.' });

    const partnership = await Partnership.create({
      project: project._id, partner: req.user._id, type, details, amount: amount ? Number(amount) : undefined,
    });
    await notify([project.university], `${req.user.organization || req.user.name} offered ${type.replace('_', ' ')} for "${project.problem.title}".`, `/projects/${project._id}`);
    res.status(201).json(partnership);
  } catch (err) {
    next(err);
  }
};

exports.respondToOffer = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    if (!same(project.university, req.user._id) && !isStaff(req.user)) return res.status(403).json({ message: 'You cannot respond to this offer.' });
    if (!['accepted', 'declined'].includes(req.body.status)) return res.status(400).json({ message: 'Invalid status.' });

    const offer = await Partnership.findOne({ _id: req.params.pid, project: project._id });
    if (!offer) return res.status(404).json({ message: 'Offer not found.' });
    offer.status = req.body.status;
    await offer.save();
    await notify([offer.partner], `Your offer for "${project.problem.title}" was ${offer.status}.`, `/projects/${project._id}`);
    res.json(offer);
  } catch (err) {
    next(err);
  }
};

// ---- project chat (stage 7) ----
exports.listMessages = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    const messages = await Message.find({ project: project._id }).populate('sender', 'name role').sort({ createdAt: 1 }).limit(200);
    res.json(messages);
  } catch (err) {
    next(err);
  }
};

exports.postMessage = async (req, res, next) => {
  try {
    const project = await load(req, res);
    if (!project) return;
    const text = (req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Write a message first.' });

    const msg = await Message.create({ project: project._id, sender: req.user._id, text });
    const others = (await participants(project)).filter((id) => !same(id, req.user._id));
    await notify(others, `New message in "${project.problem.title}"`, `/projects/${project._id}`);
    res.status(201).json(await msg.populate('sender', 'name role'));
  } catch (err) {
    next(err);
  }
};
