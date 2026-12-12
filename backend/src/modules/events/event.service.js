import mongoose from 'mongoose';

import { AppError } from '../../errors/AppError.js';
import Booking from '../bookings/booking.model.js';
import Event, { initializeEventIndexes } from './event.model.js';
import { isSafeInventory, safeInventoryCondition } from './inventory.js';
import {
  createEventSchema,
  addSeatsSchema,
  searchEventSchema,
  updateEventSchema
} from './event.validation.js';

export const publicEvent = (event) => {
  const result = {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: event.ticketPrice,
    seatsAvailable: event.seatsAvailable
  };

  if (event.imageUrl !== undefined) {
    result.imageUrl = event.imageUrl;
  }

  return result;
};

export const createEvent = async (input) => {
  const result = createEventSchema.safeParse(input);

  if (!result.success) {
    throw new AppError('Invalid event data.', 400);
  }

  await initializeEventIndexes();

  const eventData = {
    ...result.data,
    eventCode: result.data.eventCode.toUpperCase()
  };

  try {
    const event = await Event.create(eventData);
    return publicEvent(event);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code is already registered.', 409);
    }

    throw error;
  }
};

export const listUpcomingEvents = async () => {
  return findUpcomingEvents();
};

export const getUpcomingEventById = async (id) => {
  validateEventId(id);

  const event = await Event.findOne({
    _id: id,
    dateTime: { $gt: new Date() },
    deletedAt: null,
    archived: { $ne: true }
  });

  if (!event) {
    throw new AppError('Event not found.', 404);
  }

  return publicEvent(event);
};

const findUpcomingEvents = async (filters = []) => {
  const events = await Event.find({
    $and: [
      { dateTime: { $gt: new Date() } },
      { deletedAt: null },
      { archived: { $ne: true } },
      ...filters
    ]
  }).sort({ dateTime: 1, _id: 1 });

  return events.map(publicEvent);
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const searchUpcomingEvents = async (input) => {
  const result = searchEventSchema.safeParse(input);

  if (!result.success) {
    throw new AppError('Invalid search filters.', 400);
  }

  const {
    name,
    venue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice
  } = result.data;
  const filters = [];

  if (name) {
    filters.push({ name: { $regex: escapeRegex(name), $options: 'i' } });
  }

  if (venue) {
    filters.push({ venue: { $regex: escapeRegex(venue), $options: 'i' } });
  }

  if (category) {
    filters.push({
      category: {
        $regex: `^${escapeRegex(category)}$`,
        $options: 'i'
      }
    });
  }

  if (startDate || endDate) {
    const dateTime = {};

    if (startDate) {
      dateTime.$gte = startDate;
    }

    if (endDate) {
      dateTime.$lte = endDate;
    }

    filters.push({ dateTime });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const ticketPrice = {};

    if (minPrice !== undefined) {
      ticketPrice.$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      ticketPrice.$lte = maxPrice;
    }

    filters.push({ ticketPrice });
  }

  return findUpcomingEvents(filters);
};

const validateEventId = (id) => {
  if (typeof id !== 'string' || !/^[a-f\d]{24}$/.test(id) || !mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid event ID.', 400);
  }
};

export const updateEvent = async (id, input) => {
  validateEventId(id);

  const result = updateEventSchema.safeParse(input);

  if (!result.success) {
    throw new AppError('Invalid event data.', 400);
  }

  await initializeEventIndexes();

  const updateFields = { ...result.data };
  const unsetFields = {};

  if (updateFields.eventCode !== undefined) {
    updateFields.eventCode = updateFields.eventCode.toUpperCase();
  }

  if (updateFields.imageUrl === null) {
    delete updateFields.imageUrl;
    unsetFields.imageUrl = 1;
  }

  const update = {};

  if (Object.keys(updateFields).length > 0) {
    update.$set = updateFields;
  }

  if (Object.keys(unsetFields).length > 0) {
    update.$unset = unsetFields;
  }

  try {
    const event = await Event.findOneAndUpdate(
      { _id: id, deletedAt: null, archived: { $ne: true } },
      update,
      {
        new: true,
        runValidators: true
      }
    );

    if (!event) {
      const existingEvent = await Event.exists({ _id: id });

      if (existingEvent) {
        throw new AppError('Event is archived.', 409);
      }

      throw new AppError('Event not found.', 404);
    }

    return publicEvent(event);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Event code is already registered.', 409);
    }

    throw error;
  }
};

export const deleteEvent = async (id) => {
  validateEventId(id);

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const event = await Event.findById(id).session(session);

      if (!event) {
        throw new AppError('Event not found.', 404);
      }

      if (event.deletedAt || event.archived) {
        throw new AppError('Event is archived.', 409);
      }

      const confirmedBookings = await Booking.exists({
        eventId: event._id,
        status: 'CONFIRMED'
      }).session(session);

      if (confirmedBookings) {
        throw new AppError('Event has confirmed bookings.', 409);
      }

      const hasBookingHistory = await Booking.exists({ eventId: event._id }).session(session);

      if (hasBookingHistory) {
        const archivedEvent = await Event.findOneAndUpdate(
          { _id: event._id, deletedAt: null, archived: { $ne: true } },
          { $set: { deletedAt: new Date(), archived: true } },
          { new: true, session }
        );

        if (!archivedEvent) {
          throw new AppError('Event is archived.', 409);
        }

        return;
      }

      const deletedEvent = await Event.findOneAndDelete(
        { _id: event._id, deletedAt: null, archived: { $ne: true } },
        { session }
      );

      if (!deletedEvent) {
        throw new AppError('Event is unavailable.', 409);
      }
    });
  } finally {
    await session.endSession();
  }
};

export const addSeatsToEvent = async (id, input) => {
  validateEventId(id);

  const result = addSeatsSchema.safeParse(input);

  if (!result.success) {
    throw new AppError('Invalid seat quantity.', 400);
  }

  const seats = result.data.seats;
  const maximumCurrentSeats = Number.MAX_SAFE_INTEGER - seats;
  const event = await Event.findOneAndUpdate(
    {
      _id: id,
      deletedAt: null,
      archived: { $ne: true },
      ...safeInventoryCondition({ maximum: maximumCurrentSeats })
    },
    { $inc: { seatsAvailable: seats } },
    { new: true, runValidators: true }
  );

  if (event) {
    return publicEvent(event);
  }

  const existingEvent = await Event.findById(id).lean();

  if (!existingEvent) {
    throw new AppError('Event not found.', 404);
  }

  if (existingEvent.deletedAt || existingEvent.archived) {
    throw new AppError('Event is archived.', 409);
  }

  if (!isSafeInventory(existingEvent.seatsAvailable)) {
    throw new AppError('Event inventory is invalid.', 409);
  }

  throw new AppError('Seat inventory exceeds the safe integer limit.', 400);
};
