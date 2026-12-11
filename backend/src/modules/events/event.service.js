import mongoose from 'mongoose';

import { AppError } from '../../errors/AppError.js';
import Event, { initializeEventIndexes } from './event.model.js';
import { createEventSchema, updateEventSchema } from './event.validation.js';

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
  const events = await Event.find({ dateTime: { $gt: new Date() } }).sort({
    dateTime: 1
  });

  return events.map(publicEvent);
};

const validateEventId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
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
    const event = await Event.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true
    });

    if (!event) {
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

  const event = await Event.findByIdAndDelete(id);

  if (!event) {
    throw new AppError('Event not found.', 404);
  }
};
