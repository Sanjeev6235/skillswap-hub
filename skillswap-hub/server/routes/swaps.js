const express = require('express');
const router = express.Router();
const {
  sendSwapRequest, acceptSwapRequest, rejectSwapRequest, cancelSwapRequest,
  completeSwapRequest, getSwaps, rateSwap,
} = require('../controllers/swapController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);
router.post('/send', sendSwapRequest);
router.get('/', getSwaps);
router.put('/:id/accept', validateObjectId('id'), acceptSwapRequest);
router.put('/:id/reject', validateObjectId('id'), rejectSwapRequest);
router.put('/:id/cancel', validateObjectId('id'), cancelSwapRequest);
router.put('/:id/complete', validateObjectId('id'), completeSwapRequest);
router.put('/:id/rate', validateObjectId('id'), rateSwap);

module.exports = router;
