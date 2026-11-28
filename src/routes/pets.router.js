import { Router } from 'express';
import { getPets } from '../controllers/mock.controllers.js';

const router = Router();
router.get('/', getPets);

export default router;