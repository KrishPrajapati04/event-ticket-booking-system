import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import Event from '../../src/modules/events/event.model.js';
import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase
} from '../helpers/testDb.js';
import {
  cleanupOwnedEventFixtures,
  cleanupStaleEventFixtures
} from '../helpers/eventFixtures.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = `event-create-integration-test-${randomUUID()}`;
const validPasswordHash = 'test-only-password-hash';
const createdEventCodes = new Set();

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;
let events;

const trackEventCode = (eventCode) => {
  createdEventCodes.add(eventCode);
  createdEventCodes.add(eventCode.toLowerCase());
  createdEventCodes.add(eventCode.toUpperCase());
  return eventCode;
};

const newEventCode = (label) => trackEventCode(`EVT-${testRunId}-${label}`);

const validEvent = (label, overrides = {}) => ({
  eventCode: newEventCode(label),
  name: `Test Event ${label}`,
  venue: 'Test Venue',
  category: 'CONCERT',
  dateTime: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: 25.5,
  seatsAvailable: 100,
  ...overrides
});

const createTestUser = async (role) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: `${role} Event User`,
    email: `event-create-${testRunId}-${randomUUID()}@example.com`,
    passwordHash: validPasswordHash,
    role,
    testRunId,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await users.insertOne(user);
  return user;
};

const tokenFor = (user) =>
  jwt.sign(
    { userId: user._id.toString(), role: user.role },
    testJwtSecret,
    { expiresIn: '1h' }
  );

const adminRequest = (user, event) =>
  request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${tokenFor(user)}`)
    .send(event);

describe('POST /api/events', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    const database = getTestDatabase();
    users = database.collection('users');
    events = database.collection('events');
    await cleanupStaleEventFixtures();
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        await cleanupOwnedEventFixtures({
          testRunId,
          eventCodes: createdEventCodes
        });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('creates an event as an admin and persists it in MongoDB', async () => {
    const admin = await createTestUser('ADMIN');
    const event = validEvent('successful');
    const normalizedEventCode = event.eventCode.toUpperCase();

    const response = await adminRequest(admin, event);

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('event');
    expect(response.body.event).toMatchObject({
      eventCode: normalizedEventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable
    });

    const storedEvent = await events.findOne({ eventCode: normalizedEventCode });

    expect(storedEvent).not.toBeNull();
    expect(storedEvent).toMatchObject({
      eventCode: normalizedEventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable
    });
    expect(new Date(storedEvent.dateTime).toISOString()).toBe(event.dateTime);
  }, testTimeout);

  it('rejects unauthenticated requests with HTTP 401', async () => {
    const response = await request(app)
      .post('/api/events')
      .send(validEvent('unauthenticated'));

    expect(response.status).toBe(401);
  }, testTimeout);

  it('rejects regular users with HTTP 403', async () => {
    const user = await createTestUser('USER');

    const response = await adminRequest(user, validEvent('regular-user'));

    expect(response.status).toBe(403);
  }, testTimeout);

  it('rejects duplicate event codes regardless of case with HTTP 409', async () => {
    const admin = await createTestUser('ADMIN');
    const event = validEvent('duplicate');

    expect((await adminRequest(admin, event)).status).toBe(201);

    const duplicateResponse = await adminRequest(admin, {
      ...event,
      eventCode: event.eventCode.toLowerCase()
    });

    expect(duplicateResponse.status).toBe(409);
  }, testTimeout);

  it.each([
    {
      description: 'missing required fields',
      event: { name: 'Incomplete Event' }
    },
    {
      description: 'an invalid date',
      event: validEvent('invalid-date', { dateTime: 'not-a-date' })
    },
    {
      description: 'a negative ticket price',
      event: validEvent('negative-price', { ticketPrice: -1 })
    },
    {
      description: 'a ticket price with more than two decimal places',
      event: validEvent('too-many-decimals', { ticketPrice: 10.999 })
    },
    {
      description: 'an invalid seat quantity',
      event: validEvent('invalid-seats', { seatsAvailable: 1.5 })
    }
  ])('rejects $description with HTTP 400', async ({ event }) => {
    const admin = await createTestUser('ADMIN');

    const response = await adminRequest(admin, event);

    expect(response.status).toBe(400);
  }, testTimeout);

  it('accepts zero available seats and a zero ticket price', async () => {
    const admin = await createTestUser('ADMIN');

    const response = await adminRequest(
      admin,
      validEvent('zero-values', { seatsAvailable: 0, ticketPrice: 0 })
    );

    expect(response.status).toBe(201);
  }, testTimeout);

  it('accepts a valid HTTP(S) imageUrl', async () => {
    const admin = await createTestUser('ADMIN');

    const response = await adminRequest(
      admin,
      validEvent('valid-image', { imageUrl: 'https://example.com/event.png' })
    );

    expect(response.status).toBe(201);
  }, testTimeout);

  it('accepts an omitted imageUrl', async () => {
    const admin = await createTestUser('ADMIN');
    const event = validEvent('no-image');
    delete event.imageUrl;

    const response = await adminRequest(admin, event);

    expect(response.status).toBe(201);
  }, testTimeout);

  it.each([
    { description: 'an FTP URL', imageUrl: 'ftp://example.com/event.png' },
    { description: 'a JavaScript URL', imageUrl: 'javascript:alert(1)' },
    { description: 'a relative URL', imageUrl: '/images/event.png' }
  ])('rejects $description imageUrl values with HTTP 400', async ({ imageUrl }) => {
    const admin = await createTestUser('ADMIN');

    const response = await adminRequest(
      admin,
      validEvent(`invalid-image-${randomUUID()}`, { imageUrl })
    );

    expect(response.status).toBe(400);
  }, testTimeout);
});

describe('Event model inventory validation', () => {
  it('rejects unsafe integer inventory at the model level', () => {
    const event = new Event({
      eventCode: `MODEL-${testRunId}`,
      name: 'Model Validation Event',
      venue: 'Test Venue',
      category: 'CONCERT',
      dateTime: new Date(Date.now() + 86_400_000),
      ticketPrice: 0,
      seatsAvailable: Number.MAX_SAFE_INTEGER + 1
    });

    expect(event.validateSync()?.errors.seatsAvailable).toBeDefined();
  });
});
