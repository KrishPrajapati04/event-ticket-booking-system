import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import Event from '../../src/modules/events/event.model.js';
import { malformedInventoryCases, setInventoryFixture } from '../helpers/inventoryFixtures.js';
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
const testJwtSecret = `event-seats-integration-test-${randomUUID()}`;
const createdEventIds = new Set();
const createdEventCodes = new Set();
const dates = createRelativeEventDates();

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;
let events;

const createTestUser = async (role) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: `${role} Event Seats User`,
    email: `event-seats-${testRunId}-${randomUUID()}@example.com`,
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

const createEventFixture = async (label, seatsAvailable = 10) => {
  const event = await Event.create({
    eventCode: `SEATS-${testRunId}-${label}`.toUpperCase(),
    name: `Seats Event ${label}`,
    venue: 'Seats Venue',
    category: 'CONCERT',
    dateTime: dates.middle,
    ticketPrice: 25.5,
    seatsAvailable
  });

  createdEventIds.add(event._id);
  createdEventCodes.add(event.eventCode);
  createdEventCodes.add(event.eventCode.toLowerCase());
  return event;
};

const addSeats = (user, eventId, seats) =>
  request(app)
    .post(`/api/events/${eventId}/add-seats`)
    .set('Authorization', `Bearer ${tokenFor(user)}`)
    .send({ seats });

describe('POST /api/events/:id/add-seats', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    const database = getTestDatabase();
    users = database.collection('users');
    events = database.collection('events');
    await Event.init();
    await cleanupStaleEventFixtures();
  }, testTimeout);

  beforeEach(async () => {
    await cleanupOwnedEventFixtures({
      testRunId,
      eventIds: createdEventIds,
      eventCodes: createdEventCodes
    });
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        await cleanupOwnedEventFixtures({
          testRunId,
          eventIds: createdEventIds,
          eventCodes: createdEventCodes
        });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('adds seats as an admin and persists the new inventory', async () => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture('successful', 10);

    const response = await addSeats(admin, event._id, 5);

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('event');
    expect(response.body.event.seatsAvailable).toBe(15);

    const storedEvent = await Event.findById(event._id).lean();

    expect(storedEvent.seatsAvailable).toBe(15);
  }, testTimeout);

  it('adds seats to a sold-out event', async () => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture('sold-out', 0);

    const response = await addSeats(admin, event._id, 10);

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(10);
  }, testTimeout);

  it('accumulates repeated additions correctly', async () => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture('repeated', 5);

    expect((await addSeats(admin, event._id, 2)).status).toBe(200);
    expect((await addSeats(admin, event._id, 3)).status).toBe(200);

    const storedEvent = await Event.findById(event._id).lean();

    expect(storedEvent.seatsAvailable).toBe(10);
  }, testTimeout);

  it('does not lose concurrent seat additions', async () => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture('concurrent', 0);
    const additions = 10;
    const seatsPerAddition = 3;

    const responses = await Promise.all(
      Array.from({ length: additions }, () =>
        addSeats(admin, event._id, seatsPerAddition)
      )
    );

    expect(responses.every((response) => response.status === 200)).toBe(true);

    const storedEvent = await Event.findById(event._id).lean();

    expect(storedEvent.seatsAvailable).toBe(additions * seatsPerAddition);
  }, testTimeout);

  it.each([
    { description: 'zero', seats: 0 },
    { description: 'negative', seats: -1 },
    { description: 'fractional', seats: 1.5 },
    { description: 'missing', seats: undefined },
    { description: 'string', seats: '5' },
    { description: 'unsafe integer', seats: Number.MAX_SAFE_INTEGER + 1 }
  ])('rejects $description seat quantities with HTTP 400', async ({ seats }) => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture(`invalid-${randomUUID()}`, 10);
    const payload = seats === undefined ? {} : { seats };

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send(payload);

    expect(response.status).toBe(400);
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(10);
  }, testTimeout);

  it.each([
    ['negative', -1],
    ['fractional', 1.5],
    ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
    ...malformedInventoryCases
  ])('rejects adding seats to persisted %s inventory without changing it', async (_, inventory) => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture(`corrupt-${randomUUID()}`, 10);
    const before = await setInventoryFixture(event._id, inventory);

    const response = await addSeats(admin, event._id, 2);

    expect(response.status).toBe(409);
    expect(await events.findOne({ _id: event._id })).toEqual(before);
  }, testTimeout);

  it('rejects an addition exceeding the safe integer limit without changing inventory', async () => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture('overflow', Number.MAX_SAFE_INTEGER - 1);
    const before = await events.findOne({ _id: event._id });

    expect((await addSeats(admin, event._id, 2)).status).toBe(400);
    expect(await events.findOne({ _id: event._id })).toEqual(before);
  }, testTimeout);

  it('allows adding seats exactly up to the safe integer limit', async () => {
    const admin = await createTestUser('ADMIN');
    const event = await createEventFixture('safe-limit', Number.MAX_SAFE_INTEGER - 2);

    const response = await addSeats(admin, event._id, 2);

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(Number.MAX_SAFE_INTEGER);
    expect((await events.findOne({ _id: event._id })).seatsAvailable)
      .toBe(Number.MAX_SAFE_INTEGER);
  }, testTimeout);

  it('rejects an invalid event ID with HTTP 400', async () => {
    const admin = await createTestUser('ADMIN');

    const response = await addSeats(admin, 'not-an-object-id', 5);

    expect(response.status).toBe(400);
  }, testTimeout);

  it('returns 404 for a nonexistent event', async () => {
    const admin = await createTestUser('ADMIN');
    const missingId = new mongoose.Types.ObjectId();

    const response = await addSeats(admin, missingId, 5);

    expect(response.status).toBe(404);
  }, testTimeout);

  it('rejects unauthenticated requests with HTTP 401', async () => {
    const event = await createEventFixture('unauthenticated', 10);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({ seats: 5 });

    expect(response.status).toBe(401);
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(10);
  }, testTimeout);

  it('rejects regular-user requests with HTTP 403', async () => {
    const user = await createTestUser('USER');
    const event = await createEventFixture('regular-user', 10);

    const response = await addSeats(user, event._id, 5);

    expect(response.status).toBe(403);
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(10);
  }, testTimeout);
});
