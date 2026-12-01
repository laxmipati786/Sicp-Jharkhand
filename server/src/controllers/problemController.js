const Problem = require('../models/Problem');
const User = require('../models/User');
const ai = require('../services/aiService');
const { notify, notifyRoles } = require('../services/notificationService');

const fileType = (m) => (m.startsWith('image') ? 'image' : m.startsWith('video') ? 'video' : 'document');
const num = (v) => (v !== undefined && v !== '' && !isNaN(Number(v)) ? Number(v) : undefined);

// Stage 1 + 2: submit, then AI categorizes, prioritizes, de-duplicates and routes
exports.create = async (req, res, next) => {
  try {
    const { title, description, district, block, village, lat, lng } = req.body;
    if (!title || !description) return res.status(400).json({ message: 'Title and description are required.' });

    const attachments = (req.files || []).map((f) => ({
      url: `/uploads/${f.filename}`,
      name: f.originalname,
      type: fileType(f.mimetype),
    }));

    const analysis = ai.analyze(`${title}. ${description}`);
    const problem = new Problem({
      title,
      description,
      submittedBy: req.user._id,
      ...analysis,
      location: { district, block, village, lat: num(lat), lng: num(lng) },
      attachments,
      status: 'validated',
    });

    const existing = await Problem.find({ status: { $nin: ['rejected', 'duplicate'] } }).select('title description location');
    const dup = ai.findDuplicate(problem, existing);

    if (dup) {
      problem.status = 'duplicate';
      problem.duplicateOf = dup._id;
    } else {
      const uni = await ai.pickUniversity(analysis.domain, district);
      if (uni) {
        problem.assignedUniversity = uni._id;
        problem.status = 'assigned';
      }
    }
    await problem.save();

    const link = `/problems/${problem._id}`;
    if (dup) {
      await notify([req.user._id], `"${title}" looks similar to a problem already on the portal, so it was linked to that one.`, `/problems/${dup._id}`);
    } else if (problem.assignedUniversity) {
      await notify([req.user._id], `"${title}" was validated as ${analysis.domain} and sent to a university.`, link);
      await notify([problem.assignedUniversity], `New challenge assigned: "${title}" (${analysis.domain})`, link);
    } else {
      await notify([req.user._id], `"${title}" was validated as ${analysis.domain}. A university will be assigned soon.`, link);
      await notifyRoles(['admin'], `"${title}" (${analysis.domain}) needs a university assigned.`, link);
    }

    res.status(201).json(problem);
  } catch (err) {
    next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const { domain, status, district } = req.query;
    const filter = {};
    if (domain) filter.domain = domain;
    if (status) filter.status = status;
    if (district) filter['location.district'] = new RegExp(`^${district.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');

    if (req.user.role === 'citizen') filter.submittedBy = req.user._id;
    if (req.user.role === 'university') filter.assignedUniversity = req.user._id;
    if (req.user.role === 'industry') filter.status = status || { $in: ['assigned', 'in_progress', 'completed'] };

    const problems = await Problem.find(filter)
      .populate('assignedUniversity', 'name organization')
      .sort({ priorityScore: -1, createdAt: -1 });
    res.json(problems);
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const problem = await Problem.findById(req.params.id)
      .populate('submittedBy', 'name organization district')
      .populate('assignedUniversity', 'name organization')
      .populate('duplicateOf', 'title');
    if (!problem) return res.status(404).json({ message: 'Problem not found.' });

    const { role, _id } = req.user;
    const mine =
      String(problem.submittedBy._id) === String(_id) || String(problem.assignedUniversity?._id) === String(_id);
    if ((role === 'citizen' || role === 'university') && !mine) {
      return res.status(403).json({ message: 'You do not have access to this problem.' });
    }
    res.json(problem);
  } catch (err) {
    next(err);
  }
};

exports.assign = async (req, res, next) => {
  try {
    const uni = await User.findOne({ _id: req.body.university, role: 'university' });
    if (!uni) return res.status(400).json({ message: 'Choose a valid university.' });

    const problem = await Problem.findById(req.params.id);
    if (!problem) return res.status(404).json({ message: 'Problem not found.' });

    problem.assignedUniversity = uni._id;
    problem.status = 'assigned';
    await problem.save();

    const link = `/problems/${problem._id}`;
    await notify([uni._id], `New challenge assigned: "${problem.title}"`, link);
    await notify([problem.submittedBy], `"${problem.title}" was assigned to ${uni.organization || uni.name}.`, link);
    res.json(problem);
  } catch (err) {
    next(err);
  }
};

exports.setStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['validated', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    const problem = await Problem.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!problem) return res.status(404).json({ message: 'Problem not found.' });
    await notify([problem.submittedBy], `"${problem.title}" was marked ${status}.`, `/problems/${problem._id}`);
    res.json(problem);
  } catch (err) {
    next(err);
  }
};
