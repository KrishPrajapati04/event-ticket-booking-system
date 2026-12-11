import { createBooking, listBookingsForUser } from './booking.service.js';

export const create = async (req, res, next) => {
  try {
    const booking = await createBooking(req.user.id, req.params.id, req.body);
    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
};

export const listMine = async (req, res, next) => {
  try {
    const bookings = await listBookingsForUser(req.user.id);
    res.status(200).json({ bookings });
  } catch (error) {
    next(error);
  }
};
