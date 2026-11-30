import { Router } from 'express';
import {
  createPost,
  getTrendingTags,
  getFeedPosts,
  getPostById,
  getUserPosts,
  toggleLikePost,
  addCommentToPost,
} from '../controllers/postController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';


const router = Router();

router.post('/', requireAuth, createPost);

router.get('/trending-tags', getTrendingTags);
router.get('/', optionalAuth, getFeedPosts);
router.get('/:id', optionalAuth, getPostById);
router.get('/user/:username', optionalAuth, getUserPosts);

router.post('/:id/like', requireAuth, toggleLikePost);
router.post('/:id/comments', requireAuth, addCommentToPost);

export default router;
