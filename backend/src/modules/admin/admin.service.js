import bcrypt from 'bcryptjs';

import { AppError } from '../../errors/AppError.js';
import { registerSchema } from '../auth/auth.validation.js';
import User, { initializeUserIndexes } from '../auth/user.model.js';

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role
});

const validateCredentials = (credentials) => {
  const result = registerSchema.safeParse(credentials);

  if (!result.success) {
    throw new AppError('Invalid admin credentials.', 400);
  }

  return result.data;
};

const findExistingUser = (email) => User.findOne({ email });

const handleExistingUser = (user) => {
  if (user.role === 'ADMIN') {
    return publicUser(user);
  }

  throw new AppError('Email is already registered to a regular user.', 409);
};

export const provisionAdmin = async (credentials) => {
  const { name, email, password } = validateCredentials(credentials);
  const normalizedEmail = email.toLowerCase();

  await initializeUserIndexes();

  const existingUser = await findExistingUser(normalizedEmail);

  if (existingUser) {
    return handleExistingUser(existingUser);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'ADMIN'
    });

    return publicUser(user);
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const concurrentUser = await findExistingUser(normalizedEmail);

    if (concurrentUser) {
      return handleExistingUser(concurrentUser);
    }

    throw new AppError('Email is already registered.', 409);
  }
};

export default provisionAdmin;
