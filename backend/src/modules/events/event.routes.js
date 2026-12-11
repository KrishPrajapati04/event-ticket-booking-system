import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { create, list } from './event.controller.js';

const router = Router();

router.get('/', authenticate, list);
router.post('/', authenticate, authorize('ADMIN'), create);

export default router;
