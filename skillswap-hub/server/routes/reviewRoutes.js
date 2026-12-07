const express = require('express');
const router = express.Router();
const { createReview, getUserReviews, canReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);
router.post('/', createReview);
router.get('/user/:userId', validateObjectId('userId'), getUserReviews);
router.get('/can-review/:userId', validateObjectId('userId'), canReview);

module.exports = router;
