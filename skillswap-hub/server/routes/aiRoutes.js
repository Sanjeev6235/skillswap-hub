const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { chat, analyzeProfile } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

// LLM calls cost money – keep them on a tighter leash than the rest of the API
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: { message: 'Too many AI requests, please slow down.' },
});

router.use(protect, aiLimiter);
router.post('/chat', chat);
router.get('/analyze', analyzeProfile);

module.exports = router;
