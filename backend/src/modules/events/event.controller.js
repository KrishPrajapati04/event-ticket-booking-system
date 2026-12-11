import { createEvent } from './event.service.js';

export const create = async (req, res, next) => {
  try {
    const event = await createEvent(req.body);
    res.status(201).json({ event });
  } catch (error) {
    next(error);
  }
};
