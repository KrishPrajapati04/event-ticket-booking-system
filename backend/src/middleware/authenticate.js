import jwt from 'jsonwebtoken';

import { AppError } from '../errors/AppError.js';
import User from '../modules/auth/user.model.js';

const unauthorized = () => new AppError('Authentication required.', 401);
const jwtErrorNames = new Set([
  'JsonWebTokenError',
  'NotBeforeError',
  'TokenExpiredError'
]);

export const authenticate = async (req, res, next) => {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match || !process.env.JWT_SECRET) {
    next(unauthorized());
    return;
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (!payload || typeof payload.userId !== 'string' || !/^[a-f\d]{24}$/i.test(payload.userId)) {
      next(unauthorized());
      return;
    }

    const user = await User.findById(payload.userId).select('_id name email role');

    if (!user) {
      next(unauthorized());
      return;
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    if (jwtErrorNames.has(error.name) || error.name === 'CastError') {
      next(unauthorized());
      return;
    }

    next(error);
  }
};

export const authenticateToken = authenticate;

export default authenticate;
