import { AppError } from '../../errors/AppError.js';
import Event, { initializeEventIndexes } from './event.model.js';
import { createEventSchema } from './event.validation.js';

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
