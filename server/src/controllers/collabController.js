// Stage 3: university teams and proposals (plus government review)
const Team = require('../models/Team');
const Proposal = require('../models/Proposal');
const Problem = require('../models/Problem');
const Project = require('../models/Project');
const { notify, notifyRoles } = require('../services/notificationService');

exports.createTeam = async (req, res, next) => {
  try {
    const { problem: problemId, members = [], mentor } = req.body;
    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ message: 'Problem not found.' });
    if (String(problem.assignedUniversity) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This challenge is not assigned to your university.' });
    }
    if (!members.length) return res.status(400).json({ message: 'Add at least one team member.' });

    const team = await Team.create({ problem: problem._id, university: req.user._id, members, mentor });
    res.status(201).json(team);
  } catch (err) {
    next(err);
  }
};

exports.createProposal = async (req, res, next) => {
  try {
    const { problem: problemId, team, title, summary, methodology, timeline, budget } = req.body;
    if (!title || !summary) return res.status(400).json({ message: 'Title and summary are required.' });

    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ message: 'Problem not found.' });
    if (String(problem.assignedUniversity) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This challenge is not assigned to your university.' });
    }

    const proposal = await Proposal.create({
      problem: problem._id, team, submittedBy: req.user._id, title, summary, methodology, timeline,
      budget: budget ? Number(budget) : undefined,
    });
    await notifyRoles(['admin', 'government'], `New proposal to review: "${title}"`, '/proposals');
    res.status(201).json(proposal);
  } catch (err) {
    next(err);
  }
};

exports.listProposals = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.user.role === 'university') filter.submittedBy = req.user._id;

    const proposals = await Proposal.find(filter)
      .populate('problem', 'title domain location')
      .populate('team')
      .populate('submittedBy', 'name organization')
      .sort({ createdAt: -1 });
    res.json(proposals);
  } catch (err) {
    next(err);
  }
};

// Approving a proposal starts the project
exports.reviewProposal = async (req, res, next) => {
  try {
    const { status, reviewNote } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });

    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) return res.status(404).json({ message: 'Proposal not found.' });
    if (proposal.status !== 'submitted') return res.status(400).json({ message: 'This proposal was already reviewed.' });

    proposal.status = status;
    proposal.reviewNote = reviewNote;
    await proposal.save();

    const problem = await Problem.findById(proposal.problem);
    let link = '/proposals';

    if (status === 'approved') {
      const project = await Project.create({
        problem: proposal.problem,
        proposal: proposal._id,
        team: proposal.team,
        university: proposal.submittedBy,
        milestones: [{ title: 'Proposal approved', kind: 'approval', status: 'approved' }],
      });
      problem.status = 'in_progress';
      await problem.save();
      link = `/projects/${project._id}`;
      await notifyRoles(['industry'], `New project open for support: "${problem.title}"`, link);
    }

    await notify([proposal.submittedBy, problem.submittedBy], `Proposal "${proposal.title}" was ${status}.`, link);
    res.json(proposal);
  } catch (err) {
    next(err);
  }
};
