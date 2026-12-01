const router = require('express').Router();
const c = require('../controllers/collabController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.post('/teams', authorize('university'), c.createTeam);
router.post('/proposals', authorize('university'), c.createProposal);
router.get('/proposals', authorize('university', 'admin', 'government'), c.listProposals);
router.patch('/proposals/:id/review', authorize('admin', 'government'), c.reviewProposal);

module.exports = router;
