const express = require('express');
const router = express.Router();
const {
  getProfile, updateProfile, getSuggestions, searchUsers,
  getUserById, recordProfileView, toggleBookmark, getBookmarks,
  getAllUsers, toggleUserBan, deleteUser, getStats,
  getLeaderboard, getXpHistory, getAnalytics,
  getPortfolio, addPortfolioItem, deletePortfolioItem,
} = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);

// Specific named routes MUST come before /:id
router.get('/leaderboard', getLeaderboard);
router.get('/suggestions', getSuggestions);
router.get('/search', searchUsers);
router.get('/bookmarks', getBookmarks);
router.get('/xp-history', getXpHistory);
router.get('/analytics', getAnalytics);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.get('/portfolio', getPortfolio);
router.post('/portfolio', addPortfolioItem);
router.delete('/portfolio/:itemId', validateObjectId('itemId'), deletePortfolioItem);

router.post('/bookmark/:id', validateObjectId('id'), toggleBookmark);

// Admin routes
router.get('/admin/stats', adminOnly, getStats);
router.get('/all', adminOnly, getAllUsers);
router.put('/:id/ban', adminOnly, validateObjectId('id'), toggleUserBan);
router.delete('/:id', adminOnly, validateObjectId('id'), deleteUser);

// Generic param routes LAST
router.post('/:id/view', validateObjectId('id'), recordProfileView);
router.get('/:id', validateObjectId('id'), getUserById);

module.exports = router;
