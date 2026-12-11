import { AppError } from '../errors/AppError.js';

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    next(new AppError('Invalid request data.', 400));
    return;
  }

  req.body = result.data;
  next();
};
