import mongoose from 'mongoose';

import { AppError } from '../../errors/AppError.js';
import Booking, { initializeBookingIndexes } from './booking.model.js';
import { createBookingSchema } from './booking.validation.js';
import Event, { initializeEventIndexes } from '../events/event.model.js';
import { isSafeInventory, safeInventoryCondition } from '../events/inventory.js';

const validateEventId = (id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    throw new AppError('Invalid event ID.', 400);
  }
};

const priceInPaise = (price) => {
  if (!Number.isFinite(price) || price < 0 || Number(price.toFixed(2)) !== price) {
    throw new AppError('Event price cannot be represented safely.', 409);
  }

  const paise = Math.round(price * 100);

  if (!Number.isSafeInteger(paise)) {
    throw new AppError('Event price cannot be represented safely.', 409);
  }

  return paise;
};

export const publicBooking = (booking) => ({
  id: booking._id.toString(),
  userId: booking.userId._id
    ? booking.userId._id.toString()
    : booking.userId.toString(),
  eventId: booking.eventId._id
    ? booking.eventId._id.toString()
    : booking.eventId.toString(),
  tickets: booking.tickets,
  ticketPriceAtBooking: booking.ticketPriceAtBooking,
  totalPrice: booking.totalPrice,
  status: booking.status,
  bookedAt: booking.bookedAt,
  cancelledAt: booking.cancelledAt,
  ...(booking.populated('eventId')
    ? {
        event: {
          id: booking.eventId._id.toString(),
          eventCode: booking.eventId.eventCode,
          name: booking.eventId.name,
          venue: booking.eventId.venue,
          category: booking.eventId.category,
          dateTime: booking.eventId.dateTime,
          ticketPrice: booking.eventId.ticketPrice,
          seatsAvailable: booking.eventId.seatsAvailable,
          ...(booking.eventId.imageUrl !== undefined
            ? { imageUrl: booking.eventId.imageUrl }
            : {})
        }
      }
    : {})
});

export const createBooking = async (userId, eventId, input) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Authentication required.', 401);
  }

  validateEventId(eventId);

  const result = createBookingSchema.safeParse(input);

  if (!result.success) {
    throw new AppError('Invalid ticket quantity.', 400);
  }

  const { tickets } = result.data;

  await Promise.all([initializeBookingIndexes(), initializeEventIndexes()]);

  const session = await mongoose.startSession();

  try {
    let responseBooking;

    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate(
        {
          _id: eventId,
          deletedAt: null,
          archived: { $ne: true },
          dateTime: { $gt: new Date() },
          ...safeInventoryCondition({ minimum: tickets })
        },
        { $inc: { seatsAvailable: -tickets } },
        { new: true, session, runValidators: true }
      );

      if (!event) {
        const existingEvent = await Event.findById(eventId).session(session).lean();

        if (!existingEvent) {
          throw new AppError('Event not found.', 404);
        }

        if (existingEvent.deletedAt || existingEvent.archived) {
          throw new AppError('Event is archived.', 409);
        }

        if (!isSafeInventory(existingEvent.seatsAvailable)) {
          throw new AppError('Event inventory is invalid.', 409);
        }

        throw new AppError('Event has started or has insufficient seats.', 409);
      }

      const unitPricePaise = priceInPaise(event.ticketPrice);
      const totalPricePaise = unitPricePaise * tickets;

      if (!Number.isSafeInteger(totalPricePaise)) {
        throw new AppError('Booking total exceeds the safe price limit.', 400);
      }

      const ticketPriceAtBooking = unitPricePaise / 100;
      const totalPrice = totalPricePaise / 100;
      const [booking] = await Booking.create(
        [{
          userId,
          eventId: event._id,
          tickets,
          ticketPriceAtBooking,
          ticketPrice: ticketPriceAtBooking,
          totalPrice,
          status: 'CONFIRMED',
          bookedAt: new Date(),
          cancelledAt: null
        }],
        { session }
      );

      responseBooking = publicBooking(booking);
    });

    return responseBooking;
  } finally {
    await session.endSession();
  }
};

export const listBookingsForUser = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Authentication required.', 401);
  }

  await initializeBookingIndexes();

  const bookings = await Booking.find({ userId })
    .populate({
      path: 'eventId',
      select: '_id eventCode name venue category dateTime ticketPrice seatsAvailable imageUrl'
    })
    .sort({ bookedAt: -1, _id: -1 });

  return bookings.map(publicBooking);
};

export const cancelBooking = async (userId, bookingId) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError('Authentication required.', 401);
  }

  if (!/^[a-f\d]{24}$/i.test(bookingId)) {
    throw new AppError('Invalid booking ID.', 400);
  }

  await Promise.all([initializeBookingIndexes(), initializeEventIndexes()]);

  const session = await mongoose.startSession();

  try {
    let responseBooking;

    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);

      if (!booking) {
        throw new AppError('Booking not found.', 404);
      }

      if (booking.userId.toString() !== userId.toString()) {
        throw new AppError('You cannot cancel this booking.', 403);
      }

      if (booking.status !== 'CONFIRMED') {
        throw new AppError('Booking cannot be cancelled.', 409);
      }

      const event = await Event.findById(booking.eventId).session(session).lean();

      if (!event) {
        throw new AppError('Event not found.', 404);
      }

      if (event.dateTime <= new Date()) {
        throw new AppError('Event has already started.', 409);
      }

      const cancelledAt = new Date();
      const updatedBooking = await Booking.findOneAndUpdate(
        { _id: booking._id, userId, status: 'CONFIRMED' },
        { $set: { status: 'CANCELLED', cancelledAt } },
        { new: true, session, runValidators: true }
      );

      if (!updatedBooking) {
        throw new AppError('Booking cannot be cancelled.', 409);
      }

      if (!isSafeInventory(event.seatsAvailable) ||
          !Number.isSafeInteger(booking.tickets) || booking.tickets < 1) {
        throw new AppError('Seat inventory cannot be restored safely.', 409);
      }

      const maximumCurrentSeats = Number.MAX_SAFE_INTEGER - booking.tickets;
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          dateTime: { $gt: new Date() },
          ...safeInventoryCondition({ maximum: maximumCurrentSeats })
        },
        { $inc: { seatsAvailable: booking.tickets } },
        { new: true, session, runValidators: true }
      );

      if (!updatedEvent) {
        throw new AppError('Seat inventory exceeds the safe integer limit.', 409);
      }

      responseBooking = publicBooking(updatedBooking);
    });

    return responseBooking;
  } finally {
    await session.endSession();
  }
};
