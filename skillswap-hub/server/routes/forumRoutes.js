const express = require('express');
const router = express.Router();
const {
  getPosts, getPost, createPost, likePost, addComment, deletePost, deleteComment,
} = require('../controllers/forumController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);
router.get('/', getPosts);
router.post('/', createPost);
router.get('/:id', validateObjectId('id'), getPost);
router.delete('/:id', validateObjectId('id'), deletePost);
router.put('/:id/like', validateObjectId('id'), likePost);
router.post('/:id/comments', validateObjectId('id'), addComment);
router.delete('/:id/comments/:commentId', validateObjectId('id', 'commentId'), deleteComment);

module.exports = router;
