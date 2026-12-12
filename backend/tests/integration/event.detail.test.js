import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import Event from '../../src/modules/events/event.model.js';
import { connectTestDB, disconnectTestDB, getTestDatabase } from '../helpers/testDb.js';
import { cleanupOwnedEventFixtures, cleanupStaleEventFixtures, createRelativeEventDates } from '../helpers/eventFixtures.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const jwtSecret = `event-detail-test-${randomUUID()}`;
const eventIds = new Set();
const eventCodes = new Set();
const dates = createRelativeEventDates();

process.env.JWT_SECRET = jwtSecret;
const { default: app } = await import('../../src/app.js');

let connection;

async function createUser(role = 'USER') {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Event Detail User',
    email: `event-list-${testRunId}-${randomUUID()}@example.com`,
    passwordHash: 'test-only-password-hash',
    role,
    testRunId,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  await getTestDatabase().collection('users').insertOne(user);
  return user;
}

function tokenFor(user) {
  return jwt.sign({ userId: user._id.toString(), role: user.role }, jwtSecret, { expiresIn: '1h' });
}

async function createEvent(overrides = {}) {
  const event = await Event.create({
    eventCode: `LIST-${testRunId}-${randomUUID()}`.toUpperCase(),
    name: 'Monsoon Brass Live',
    venue: 'Foundry Hall, Bengaluru',
    category: 'CONCERT',
    dateTime: dates.early,
    ticketPrice: 1299.5,
    seatsAvailable: 7,
    imageUrl: 'https://example.com/monsoon-brass.jpg',
    ...overrides
  });
  eventIds.add(event._id);
  eventCodes.add(event.eventCode);
  return event;
}

function getEvent(id, user) {
  return request(app).get(`/api/events/${id}`).set('Authorization', `Bearer ${tokenFor(user)}`);
}

describe('GET /api/events/:id', () => {
  beforeAll(async () => {
    connection = await connectTestDB();
    await Event.init();
    await cleanupStaleEventFixtures();
  }, testTimeout);

  beforeEach(async () => {
    await cleanupOwnedEventFixtures({ testRunId, eventIds, eventCodes });
  }, testTimeout);

  afterAll(async () => {
    try {
      if (connection?.readyState === 1) {
        await cleanupOwnedEventFixtures({ testRunId, eventIds, eventCodes });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it.each(['USER', 'ADMIN'])('returns an upcoming event with public details to an authenticated %s', async role => {
    const user = await createUser(role);
    const event = await createEvent();

    const response = await getEvent(event._id, user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      event: {
        id: event._id.toString(),
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime.toISOString(),
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
        imageUrl: event.imageUrl
      }
    });
  }, testTimeout);

  it('returns a sold-out upcoming event', async () => {
    const user = await createUser();
    const event = await createEvent({ seatsAvailable: 0 });

    const response = await getEvent(event._id, user);

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: event.id, seatsAvailable: 0 });
  }, testTimeout);

  it.each(['not-an-object-id', '507F1F77BCF86CD799439011'])('rejects invalid or noncanonical ID %s', async id => {
    const user = await createUser();

    const response = await getEvent(id, user);

    expect(response.status).toBe(400);
  }, testTimeout);

  it('returns 404 for a missing event', async () => {
    const user = await createUser();

    const response = await getEvent(new mongoose.Types.ObjectId(), user);

    expect(response.status).toBe(404);
  }, testTimeout);

  it.each([
    ['archived', { archived: true, deletedAt: new Date() }],
    ['past', { dateTime: dates.past }]
  ])('returns 404 for an %s event', async (_, overrides) => {
    const user = await createUser();
    const event = await createEvent(overrides);

    const response = await getEvent(event._id, user);

    expect(response.status).toBe(404);
  }, testTimeout);

  it('requires authentication for event details', async () => {
    const event = await createEvent();

    const response = await request(app).get(`/api/events/${event._id}`);

    expect(response.status).toBe(401);
  }, testTimeout);
});
