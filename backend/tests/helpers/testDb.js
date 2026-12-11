import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';
import mongoose from 'mongoose';

import { connectDB, disconnectDB } from '../../src/config/db.js';

const testEnvPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../.env.test'
);

dotenv.config({ path: testEnvPath });

export const TEST_DATABASE_NAME = 'event_ticket_booking_test';

const assertTestDatabase = () => {
  if (mongoose.connection.name !== TEST_DATABASE_NAME) {
    throw new Error(
      `Expected database ${TEST_DATABASE_NAME}, but connected to a different database.`
    );
  }
};

export const connectTestDB = async () => {
  const testMongoUri = process.env.TEST_MONGODB_URI;

  if (!testMongoUri) {
    throw new Error(
      'TEST_MONGODB_URI is required. Set it in backend/.env.test or the environment.'
    );
  }

  try {
    await connectDB(testMongoUri, TEST_DATABASE_NAME);
    assertTestDatabase();
  } catch (error) {
    await disconnectTestDB();
    throw error;
  }

  return mongoose.connection;
};

export const getTestDatabase = () => {
  assertTestDatabase();

  if (!mongoose.connection.db) {
    throw new Error('Test database connection is not ready.');
  }

  return mongoose.connection.db;
};

export const disconnectTestDB = async () => {
  await disconnectDB();
};
