import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { create } from './event.controller.js';

const router = Router();

router.post('/', authenticate, authorize('ADMIN'), create);

export default router;
