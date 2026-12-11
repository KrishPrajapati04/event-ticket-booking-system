import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import Booking, { initializeBookingIndexes } from '../../src/modules/bookings/booking.model.js';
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
const testJwtSecret = `event-manage-integration-test-${randomUUID()}`;
const createdEventIds = new Set();
const createdEventCodes = new Set();
const dates = createRelativeEventDates();

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const createTestUser = async (role) => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: `${role} Event Manage User`,
    email: `event-manage-${testRunId}-${randomUUID()}@example.com`,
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
    eventCode: `MANAGE-${testRunId}-${label}`.toUpperCase(),
    name: `Manage Event ${label}`,
    venue: 'Manage Venue',
    category: 'CONCERT',
    dateTime: dates.middle,
    ticketPrice: 25.5,
    seatsAvailable: 100,
    ...overrides
  });

  createdEventIds.add(event._id);
  createdEventCodes.add(event.eventCode);
  createdEventCodes.add(event.eventCode.toLowerCase());
  return event;
};

const createBookingFixture = async (user, event, overrides = {}) =>
  Booking.create({
    userId: user._id,
    eventId: event._id,
    tickets: 2,
    ticketPriceAtBooking: event.ticketPrice,
    ticketPrice: event.ticketPrice,
    totalPrice: event.ticketPrice * 2,
    status: 'CONFIRMED',
    bookedAt: new Date(),
    cancelledAt: null,
    ...overrides
  });

const updateEvent = (user, eventId, payload) =>
  request(app)
    .put(`/api/events/${eventId}`)
    .set('Authorization', `Bearer ${tokenFor(user)}`)
    .send(payload);

const deleteEvent = (user, eventId) =>
  request(app)
    .delete(`/api/events/${eventId}`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);

const createBookingRequest = (user, eventId, tickets = 1) =>
  request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${tokenFor(user)}`)
    .send({ tickets });

const cleanupBookings = async () => {
  const database = getTestDatabase();
  const fixtureUsers = await database.collection('users')
    .find({ testRunId }, { projection: { _id: 1 } })
    .toArray();
  const userIds = fixtureUsers.map(({ _id }) => _id);
  const filters = [];

  if (createdEventIds.size) {
    filters.push({ eventId: { $in: [...createdEventIds] } });
  }

  if (userIds.length) {
    filters.push({ userId: { $in: userIds } });
  }

  if (filters.length) {
    await database.collection('bookings').deleteMany({ $or: filters });
  }
};

describe('event management', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection('users');
    await Promise.all([Event.init(), initializeBookingIndexes()]);
    await cleanupStaleEventFixtures();
  }, testTimeout);

  beforeEach(async () => {
    await cleanupBookings();
    await cleanupOwnedEventFixtures({
      testRunId,
      eventIds: createdEventIds,
      eventCodes: createdEventCodes
    });
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        await cleanupBookings();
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

  describe('PUT /api/events/:id', () => {
    it.each([
      ['an unknown field', { unexpected: 'unsupported' }],
      ['an unknown field alongside a valid field', { name: 'Attempted rename', unexpected: true }],
      ['an empty body', {}]
    ])('rejects %s with HTTP 400 without changing the event', async (_, payload) => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('invalid-fields-' + randomUUID());
      const events = getTestDatabase().collection('events');
      const before = await events.findOne({ _id: event._id });

      const response = await updateEvent(admin, event._id, payload);

      expect(response.status).toBe(400);
      expect(await events.findOne({ _id: event._id })).toEqual(before);
    }, testTimeout);

    it('updates an event as an admin and persists the changes', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('successful');
      const dateTime = dates.later.toISOString();

      const response = await updateEvent(admin, event._id, {
        name: 'Updated Event',
        venue: 'Updated Venue',
        category: 'THEATRE',
        dateTime,
        ticketPrice: 40.25
      });

      expect(response.status).toBe(200);
      expect(response.body.event).toMatchObject({
        id: event._id.toString(),
        eventCode: event.eventCode,
        name: 'Updated Event',
        venue: 'Updated Venue',
        category: 'THEATRE',
        ticketPrice: 40.25
      });

      const storedEvent = await Event.findById(event._id).lean();

      expect(storedEvent).toMatchObject({
        name: 'Updated Event',
        venue: 'Updated Venue',
        category: 'THEATRE',
        ticketPrice: 40.25
      });
      expect(storedEvent.dateTime.toISOString()).toBe(dateTime);
    }, testTimeout);

    it('preserves unchanged fields during a partial update', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('partial', {
        imageUrl: 'https://example.com/original.png'
      });

      const response = await updateEvent(admin, event._id, {
        name: 'Partially Updated Event'
      });

      expect(response.status).toBe(200);

      const storedEvent = await Event.findById(event._id).lean();

      expect(storedEvent).toMatchObject({
        eventCode: event.eventCode,
        name: 'Partially Updated Event',
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
        imageUrl: event.imageUrl
      });
    }, testTimeout);

    it('allows an event to retain its own code during an update', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('own-code');

      const response = await updateEvent(admin, event._id, {
        eventCode: event.eventCode.toLowerCase(),
        name: 'Updated With Own Code'
      });

      expect(response.status).toBe(200);
      expect(response.body.event.eventCode).toBe(event.eventCode);
    }, testTimeout);

    it('rejects duplicate event codes, including case variations, with HTTP 409', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('duplicate-source');
      const duplicate = await createEventFixture('duplicate-target');

      const response = await updateEvent(admin, event._id, {
        eventCode: duplicate.eventCode.toLowerCase()
      });

      expect(response.status).toBe(409);
    }, testTimeout);

    it.each([
      { description: 'invalid fields', payload: { name: '' } },
      { description: 'an invalid event code', payload: { eventCode: '' } },
      { description: 'a negative price', payload: { ticketPrice: -1 } },
      { description: 'a price with more than two decimal places', payload: { ticketPrice: 10.999 } },
      { description: 'an invalid date', payload: { dateTime: 'not-a-date' } },
      { description: 'an invalid poster URL', payload: { imageUrl: 'ftp://example.com/poster.png' } },
      { description: 'a relative poster URL', payload: { imageUrl: '/images/poster.png' } }
    ])('rejects $description with HTTP 400', async ({ payload }) => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('invalid-update');

      const response = await updateEvent(admin, event._id, payload);

      expect(response.status).toBe(400);
    }, testTimeout);

    it('updates an optional imageUrl', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('image-update', {
        imageUrl: 'https://example.com/original.png'
      });
      const imageUrl = 'https://example.com/updated.png';

      const response = await updateEvent(admin, event._id, { imageUrl });

      expect(response.status).toBe(200);
      expect(response.body.event.imageUrl).toBe(imageUrl);
      expect((await Event.findById(event._id).lean()).imageUrl).toBe(imageUrl);
    }, testTimeout);

    it('clears an optional imageUrl', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('image-clear', {
        imageUrl: 'https://example.com/original.png'
      });

      const response = await updateEvent(admin, event._id, { imageUrl: null });

      expect(response.status).toBe(200);
      expect(response.body.event).not.toHaveProperty('imageUrl');
      expect((await Event.findById(event._id).lean()).imageUrl).toBeUndefined();
    }, testTimeout);

    it('rejects direct seatsAvailable updates with HTTP 400', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('seats-update');

      const response = await updateEvent(admin, event._id, {
        seatsAvailable: event.seatsAvailable + 10
      });

      expect(response.status).toBe(400);
    }, testTimeout);

    it('rejects an invalid ID with HTTP 400', async () => {
      const admin = await createTestUser('ADMIN');

      const response = await updateEvent(admin, 'not-an-object-id', {
        name: 'Invalid ID Event'
      });

      expect(response.status).toBe(400);
    }, testTimeout);

    it('returns 404 for a nonexistent event', async () => {
      const admin = await createTestUser('ADMIN');
      const missingId = new mongoose.Types.ObjectId();

      const response = await updateEvent(admin, missingId, {
        name: 'Missing Event'
      });

      expect(response.status).toBe(404);
    }, testTimeout);
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event as an admin and removes it from listings', async () => {
      const admin = await createTestUser('ADMIN');
      const event = await createEventFixture('delete-success');

      const response = await deleteEvent(admin, event._id);

      expect(response.status).toBe(204);
      expect(await Event.findById(event._id)).toBeNull();

      const listingResponse = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${tokenFor(admin)}`);

      expect(listingResponse.status).toBe(200);
      expect(listingResponse.body.events.map((item) => item.eventCode)).not.toContain(
        event.eventCode
      );
    }, testTimeout);

    it('rejects deletion of an event with a confirmed booking', async () => {
      const admin = await createTestUser('ADMIN');
      const user = await createTestUser('USER');
      const event = await createEventFixture('confirmed-booking');
      await createBookingFixture(user, event);

      const response = await deleteEvent(admin, event._id);

      expect(response.status).toBe(409);
      expect(await Event.findById(event._id)).not.toBeNull();
    }, testTimeout);

    it('archives an event with only cancelled bookings and excludes it from discovery and mutations', async () => {
      const admin = await createTestUser('ADMIN');
      const user = await createTestUser('USER');
      const event = await createEventFixture('cancelled-booking', {
        imageUrl: 'https://example.com/archived-event.png'
      });
      const booking = await createBookingFixture(user, event, {
        status: 'CANCELLED',
        cancelledAt: new Date()
      });

      const deletionResponse = await deleteEvent(admin, event._id);

      expect(deletionResponse.status).toBe(204);
      const archivedEvent = await getTestDatabase().collection('events')
        .findOne({ _id: event._id });
      expect(archivedEvent.archived).toBe(true);

      const listingResponse = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${tokenFor(user)}`);
      const searchResponse = await request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${tokenFor(user)}`);

      expect(listingResponse.body.events.map(({ id }) => id)).not.toContain(event._id.toString());
      expect(searchResponse.body.events.map(({ id }) => id)).not.toContain(event._id.toString());
      expect((await createBookingRequest(user, event._id)).status).toBe(409);
      expect((await updateEvent(admin, event._id, { name: 'Changed archived event' })).status)
        .toBe(409);
      expect((await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`)
        .send({ seats: 1 })).status).toBe(409);

      const storedBooking = await Booking.findById(booking._id).lean();
      expect(storedBooking.status).toBe('CANCELLED');
    }, testTimeout);

    it('does not create an orphaned booking when booking races with event deletion', async () => {
      const admin = await createTestUser('ADMIN');
      const user = await createTestUser('USER');
      const event = await createEventFixture('booking-delete-race', {
        seatsAvailable: 2
      });

      const [bookingResponse, deletionResponse] = await Promise.all([
        createBookingRequest(user, event._id, 1),
        deleteEvent(admin, event._id)
      ]);
      const persistedBooking = await Booking.findOne({
        userId: user._id,
        eventId: event._id
      }).lean();

      if (bookingResponse.status === 201) {
        expect(deletionResponse.status).toBe(409);
        expect(persistedBooking).not.toBeNull();
        expect(await Event.findById(event._id)).not.toBeNull();
      } else {
        expect([404, 409]).toContain(bookingResponse.status);
        expect(deletionResponse.status).toBe(204);
        expect(persistedBooking).toBeNull();
        expect(await Event.findById(event._id)).toBeNull();
      }
    }, testTimeout);

    it('rejects an invalid ID with HTTP 400', async () => {
      const admin = await createTestUser('ADMIN');

      const response = await deleteEvent(admin, 'not-an-object-id');

      expect(response.status).toBe(400);
    }, testTimeout);

    it('returns 404 for a nonexistent event', async () => {
      const admin = await createTestUser('ADMIN');
      const missingId = new mongoose.Types.ObjectId();

      const response = await deleteEvent(admin, missingId);

      expect(response.status).toBe(404);
    }, testTimeout);
  });

  it.each([
    { method: 'put', label: 'update' },
    { method: 'delete', label: 'delete' }
  ])('rejects unauthenticated $label requests with HTTP 401', async ({ method }) => {
    const event = await createEventFixture(`unauthenticated-${method}`);
    const requestBuilder = request(app)[method](`/api/events/${event._id}`);

    if (method === 'put') {
      requestBuilder.send({ name: 'Unauthenticated Update' });
    }

    const response = await requestBuilder;

    expect(response.status).toBe(401);
  }, testTimeout);

  it.each([
    { method: 'put', label: 'update' },
    { method: 'delete', label: 'delete' }
  ])('rejects regular-user $label requests with HTTP 403', async ({ method }) => {
    const user = await createTestUser('USER');
    const event = await createEventFixture(`regular-${method}`);
    const requestBuilder = request(app)
      [method](`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${tokenFor(user)}`);

    if (method === 'put') {
      requestBuilder.send({ name: 'Regular User Update' });
    }

    const response = await requestBuilder;

    expect(response.status).toBe(403);
  }, testTimeout);
});
