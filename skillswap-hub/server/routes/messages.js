const express = require('express');
const router = express.Router();
const { getMessages, sendMessage, getConversations } = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);
router.get('/conversations', getConversations);
router.get('/:userId', validateObjectId('userId'), getMessages);
router.post('/', sendMessage);

module.exports = router;
