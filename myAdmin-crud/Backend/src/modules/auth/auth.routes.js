import { Router } from 'express';

import {
  login,
  refresh,
  logout,
  me,
  updateProfile,
} from './auth.controller.js';

import { authenticateUser } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', authenticateUser, me);
router.patch('/profile', authenticateUser, updateProfile);

export default router;
