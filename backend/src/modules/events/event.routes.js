import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import eventBookingRoutes from '../bookings/eventBooking.routes.js';
import {
  addSeats,
  create,
  getById,
  list,
  remove,
  search,
  update
} from './event.controller.js';

const router = Router();

router.use('/', eventBookingRoutes);
router.get('/', authenticate, list);
router.get('/search', authenticate, search);
router.get('/:id', authenticate, getById);
router.post('/', authenticate, authorize('ADMIN'), create);
router.post('/:id/add-seats', authenticate, authorize('ADMIN'), addSeats);
router.put('/:id', authenticate, authorize('ADMIN'), update);
router.delete('/:id', authenticate, authorize('ADMIN'), remove);

export default router;
