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
import {
  cleanupOwnedEventFixtures,
  cleanupStaleEventFixtures,
  createRelativeEventDates
} from '../helpers/eventFixtures.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = `event-list-integration-test-${randomUUID()}`;
const createdEventCodes = new Set();

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const dates = createRelativeEventDates();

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
    dateTime: dates.early,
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

describe('GET /api/events', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection('users');
    await Event.init();
    await cleanupStaleEventFixtures();
  }, testTimeout);

  beforeEach(async () => {
    await cleanupOwnedEventFixtures({
      testRunId,
      eventCodes: createdEventCodes
    });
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
      dateTime: dates.past
    });
    const futureEvent = await createEventFixture('future', {
      dateTime: dates.early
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
      dateTime: dates.early,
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

  it('sorts events by dateTime ascending and then ID ascending', async () => {
    const user = await createTestUser('USER');
    const [lateId, middleId, tiedId, earlyId] = Array.from(
      { length: 4 }, () => new mongoose.Types.ObjectId()
    ).sort((a, b) => a.toString().localeCompare(b.toString()));
    const lateEvent = await createEventFixture('late', {
      _id: lateId,
      dateTime: dates.late
    });
    const earlyEvent = await createEventFixture('early', {
      _id: earlyId,
      dateTime: dates.early
    });
    const tiedEvent = await createEventFixture('tied', {
      _id: tiedId,
      dateTime: dates.middle
    });
    const middleEvent = await createEventFixture('middle', {
      _id: middleId,
      dateTime: dates.middle
    });

    const response = await listEvents(user);
    const eventCodes = response.body.events.map((event) => event.eventCode);

    expect(response.status).toBe(200);
    expect(eventCodes).toEqual([
      earlyEvent.eventCode,
      middleEvent.eventCode,
      tiedEvent.eventCode,
      lateEvent.eventCode
    ]);
  }, testTimeout);

  it('returns event details and optional imageUrl', async () => {
    const user = await createTestUser('USER');
    const eventWithImage = await createEventFixture('with-image', {
      dateTime: dates.early,
      imageUrl: 'https://example.com/event.png'
    });
    const eventWithoutImage = await createEventFixture('without-image', {
      dateTime: dates.middle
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
