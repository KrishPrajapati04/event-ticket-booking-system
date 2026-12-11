import { AppError } from '../errors/AppError.js';

export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    next(new AppError('Authentication required.', 401));
    return;
  }

  if (!allowedRoles.includes(req.user.role)) {
    next(new AppError('Insufficient permissions.', 403));
    return;
  }

  next();
};

export const requireRole = authorize;

export default authorize;
