const router = require('express').Router();
const c = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', c.list);
router.get('/:id', c.getOne);
router.post('/:id/milestones', authorize('university'), c.addMilestone);
router.patch('/:id/milestones/:mid', authorize('university', 'admin', 'government'), c.updateMilestone);
router.post('/:id/ip', authorize('university'), c.addIp);
router.patch('/:id/complete', authorize('admin', 'government'), c.complete);
router.post('/:id/partnerships', authorize('industry'), c.offerSupport);
router.patch('/:id/partnerships/:pid', authorize('university', 'admin', 'government'), c.respondToOffer);
router.get('/:id/messages', c.listMessages);
router.post('/:id/messages', c.postMessage);

module.exports = router;
