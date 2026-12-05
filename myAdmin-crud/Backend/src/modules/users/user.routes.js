import { Router } from 'express';
import { authenticateAdmin } from '../../middleware/auth.middleware.js';
import {
  createUser,
  getUsers,
  getUserById,
  replaceUser,
  updateUser,
  deleteUser,
} from './user.controller.js';

const router = Router();

router.use(authenticateAdmin);
router.post('/', createUser);
router.get('/', getUsers);
router.get('/:id', getUserById);
router.put('/:id', replaceUser);
router.patch('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;
