const router = require('express').Router();
const c = require('../controllers/miscController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/notifications', c.listNotifications);
router.patch('/notifications/read-all', c.markAllRead);
router.patch('/notifications/:id/read', c.markRead);
router.get('/users', authorize('admin', 'government'), c.listUsers);
router.get('/analytics/summary', c.summary);

module.exports = router;
