const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getNotifications, markAsRead, markOneAsRead, deleteNotification,
} = require('../controllers/notificationController');

router.use(protect);
router.get('/', getNotifications);
router.put('/read-all', markAsRead);
router.put('/:id/read', validateObjectId('id'), markOneAsRead);
router.delete('/:id', validateObjectId('id'), deleteNotification);

module.exports = router;
