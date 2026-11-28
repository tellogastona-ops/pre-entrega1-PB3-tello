import { Router } from 'express';
import { getUsers } from '../controllers/mock.controllers.js';

const router = Router();
router.get('/', getUsers);

export default router;