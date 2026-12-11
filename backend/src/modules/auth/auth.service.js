import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { AppError } from '../../errors/AppError.js';
import User, { initializeUserIndexes } from './user.model.js';

const bcryptMaxPasswordBytes = 72;
const defaultJwtExpiresIn = '1d';

const normalizeEmail = (email) => email.trim().toLowerCase();

const ensurePasswordLength = (password) => {
  if (Buffer.byteLength(password, 'utf8') > bcryptMaxPasswordBytes) {
    throw new AppError('Password must not exceed 72 bytes.', 400);
  }
};

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role
});

const jwtConfig = () => ({
  secret: process.env.JWT_SECRET,
  expiresIn: process.env.JWT_EXPIRES_IN || defaultJwtExpiresIn
});

export const validateJwtConfig = () => {
  const { secret, expiresIn } = jwtConfig();

  if (!secret) {
    throw new Error('JWT_SECRET is required.');
  }

  jwt.sign({ configurationCheck: true }, secret, { expiresIn });
};

export const registerUser = async ({ name, email, password }) => {
  ensurePasswordLength(password);
  const normalizedEmail = normalizeEmail(email);

  await initializeUserIndexes();

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new AppError('Email is already registered.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'USER'
    });

    return publicUser(user);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Email is already registered.', 409);
    }

    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  const passwordMatches = user
    ? await bcrypt.compare(password, user.passwordHash)
    : false;

  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  const { secret, expiresIn } = jwtConfig();

  if (!secret) {
    throw new Error('JWT_SECRET is required.');
  }

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    secret,
    { expiresIn }
  );

  return { token, user: publicUser(user) };
};
