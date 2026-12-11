import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import Event from '../../src/modules/events/event.model.js';
import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase
} from '../helpers/testDb.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = `event-list-integration-test-${randomUUID()}`;
const createdEventCodes = new Set();
const createdUserIds = new Set();
const ownedEventCodePattern = /^(?:EVT|LIST)-[0-9a-f-]{36}-.+$/i;
const ownedUserEmailPattern = /^event-(?:create|list)-[0-9a-f-]{36}-[0-9a-f-]{36}@example\.com$/i;

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const dates = {
  past: '2020-01-01T12:00:00.000Z',
  early: '2030-01-01T12:00:00.000Z',
  middle: '2030-02-01T12:00:00.000Z',
  late: '2030-03-01T12:00:00.000Z'
};

const createTestUser = async (role) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: `${role} Event List User`,
    email: `event-list-${testRunId}-${randomUUID()}@example.com`,
    passwordHash: 'test-only-password-hash',
    role,
    testRunId,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await users.insertOne(user);
  createdUserIds.add(user._id);
  return user;
};

const tokenFor = (user) =>
  jwt.sign(
    { userId: user._id.toString(), role: user.role },
    testJwtSecret,
    { expiresIn: '1h' }
  );

const createEventFixture = async (label, overrides = {}) => {
  const event = await Event.create({
    eventCode: `LIST-${testRunId}-${label}`.toUpperCase(),
    name: `Listed Event ${label}`,
    venue: 'Listing Venue',
    category: 'CONCERT',
    dateTime: new Date(dates.early),
    ticketPrice: 25.5,
    seatsAvailable: 100,
    ...overrides
  });

  createdEventCodes.add(event.eventCode);
  return event;
};

const listEvents = (user) =>
  request(app)
    .get('/api/events')
    .set('Authorization', `Bearer ${tokenFor(user)}`);

const cleanupOwnedFixtures = async () => {
  const database = getTestDatabase();

  await database.collection('events').deleteMany({
    $or: [
      { eventCode: { $in: [...createdEventCodes] } },
      { eventCode: { $regex: ownedEventCodePattern } }
    ]
  });
  await database.collection('users').deleteMany({
    $or: [
      { testRunId },
      { email: { $regex: ownedUserEmailPattern } }
    ]
  });

  createdEventCodes.clear();
  createdUserIds.clear();
};

describe('GET /api/events', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection('users');
    await Event.init();
    await cleanupOwnedFixtures();
  }, testTimeout);

  beforeEach(async () => {
    await cleanupOwnedFixtures();
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        await cleanupOwnedFixtures();
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('allows an authenticated USER to list events', async () => {
    const user = await createTestUser('USER');
    await createEventFixture('user-access');

    const response = await listEvents(user);

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual(expect.any(Array));
  }, testTimeout);

  it('allows an authenticated ADMIN to list events', async () => {
    const admin = await createTestUser('ADMIN');
    await createEventFixture('admin-access');

    const response = await listEvents(admin);

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual(expect.any(Array));
  }, testTimeout);

  it('rejects unauthenticated requests with HTTP 401', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  }, testTimeout);

  it('returns only future events', async () => {
    const user = await createTestUser('USER');
    const pastEvent = await createEventFixture('past', {
      dateTime: new Date(dates.past)
    });
    const futureEvent = await createEventFixture('future', {
      dateTime: new Date(dates.early)
    });

    const response = await listEvents(user);
    const eventCodes = response.body.events.map((event) => event.eventCode);

    expect(response.status).toBe(200);
    expect(eventCodes).toContain(futureEvent.eventCode);
    expect(eventCodes).not.toContain(pastEvent.eventCode);
  }, testTimeout);

  it('keeps sold-out future events visible', async () => {
    const user = await createTestUser('USER');
    const soldOutEvent = await createEventFixture('sold-out', {
      dateTime: new Date(dates.early),
      seatsAvailable: 0
    });

    const response = await listEvents(user);
    const listedEvent = response.body.events.find(
      (event) => event.eventCode === soldOutEvent.eventCode
    );

    expect(response.status).toBe(200);
    expect(listedEvent).toMatchObject({
      eventCode: soldOutEvent.eventCode,
      seatsAvailable: 0
    });
  }, testTimeout);

  it('sorts events by dateTime ascending', async () => {
    const user = await createTestUser('USER');
    const lateEvent = await createEventFixture('late', {
      dateTime: new Date(dates.late)
    });
    const earlyEvent = await createEventFixture('early', {
      dateTime: new Date(dates.early)
    });
    const middleEvent = await createEventFixture('middle', {
      dateTime: new Date(dates.middle)
    });

    const response = await listEvents(user);
    const eventCodes = response.body.events.map((event) => event.eventCode);

    expect(response.status).toBe(200);
    expect(eventCodes).toEqual([
      earlyEvent.eventCode,
      middleEvent.eventCode,
      lateEvent.eventCode
    ]);
  }, testTimeout);

  it('returns event details and optional imageUrl', async () => {
    const user = await createTestUser('USER');
    const eventWithImage = await createEventFixture('with-image', {
      dateTime: new Date(dates.early),
      imageUrl: 'https://example.com/event.png'
    });
    const eventWithoutImage = await createEventFixture('without-image', {
      dateTime: new Date(dates.middle)
    });

    const response = await listEvents(user);
    const listedWithImage = response.body.events.find(
      (event) => event.eventCode === eventWithImage.eventCode
    );
    const listedWithoutImage = response.body.events.find(
      (event) => event.eventCode === eventWithoutImage.eventCode
    );

    expect(response.status).toBe(200);
    expect(listedWithImage).toMatchObject({
      eventCode: eventWithImage.eventCode,
      name: eventWithImage.name,
      venue: eventWithImage.venue,
      category: eventWithImage.category,
      dateTime: eventWithImage.dateTime.toISOString(),
      ticketPrice: eventWithImage.ticketPrice,
      seatsAvailable: eventWithImage.seatsAvailable,
      imageUrl: eventWithImage.imageUrl
    });
    expect(listedWithoutImage).toMatchObject({
      eventCode: eventWithoutImage.eventCode,
      name: eventWithoutImage.name,
      venue: eventWithoutImage.venue,
      category: eventWithoutImage.category,
      dateTime: eventWithoutImage.dateTime.toISOString(),
      ticketPrice: eventWithoutImage.ticketPrice,
      seatsAvailable: eventWithoutImage.seatsAvailable
    });
  }, testTimeout);

  it('returns an empty events array when no upcoming events exist', async () => {
    const user = await createTestUser('USER');

    const response = await listEvents(user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  }, testTimeout);
});
