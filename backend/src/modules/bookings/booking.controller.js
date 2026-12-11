import { createBooking } from './booking.service.js';

export const create = async (req, res, next) => {
  try {
    const booking = await createBooking(req.user.id, req.params.id, req.body);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
};
