const router = require('express').Router();
const c = require('../controllers/problemController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);
router.post('/', authorize('citizen', 'government', 'admin'), upload.array('attachments', 5), c.create);
router.get('/', c.list);
router.get('/:id', c.getOne);
router.post('/:id/assign', authorize('admin'), c.assign);
router.patch('/:id/status', authorize('admin', 'government'), c.setStatus);

module.exports = router;
