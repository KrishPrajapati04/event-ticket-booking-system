import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { create } from './booking.controller.js';

const router = Router();

router.post('/:id/book', authenticate, create);

export default router;
