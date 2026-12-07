const express = require('express');
const router = express.Router();
const { getSessions, createSession, updateSession, cancelSession } = require('../controllers/sessionController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);
router.get('/', getSessions);
router.post('/', createSession);
router.put('/:id', validateObjectId('id'), updateSession);
router.delete('/:id', validateObjectId('id'), cancelSession);

module.exports = router;
