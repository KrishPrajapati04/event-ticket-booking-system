import {
  createEvent,
  addSeatsToEvent,
  deleteEvent,
  getUpcomingEventById,
  listUpcomingEvents,
  searchUpcomingEvents,
  updateEvent
} from './event.service.js';

export const create = async (req, res, next) => {
  try {
    const event = await createEvent(req.body);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
};

export const list = async (req, res, next) => {
  try {
    const events = await listUpcomingEvents();
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const event = await getUpcomingEventById(req.params.id);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
};

export const search = async (req, res, next) => {
  try {
    const events = await searchUpcomingEvents(req.query);
    res.status(200).json({ events });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const event = await updateEvent(req.params.id, req.body);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await deleteEvent(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const addSeats = async (req, res, next) => {
  try {
    const event = await addSeatsToEvent(req.params.id, req.body);
    res.status(200).json({ event });
  } catch (error) {
    next(error);
  }
};
