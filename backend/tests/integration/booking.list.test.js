import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import Booking, { initializeBookingIndexes } from '../../src/modules/bookings/booking.model.js';
import Event, { initializeEventIndexes } from '../../src/modules/events/event.model.js';
import { connectTestDB, disconnectTestDB, getTestDatabase } from '../helpers/testDb.js';
import { createRelativeEventDates } from '../helpers/eventFixtures.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = 'booking-list-integration-test-' + randomUUID();
const dates = createRelativeEventDates();
const eventIds = new Set();
const userIds = new Set();
const bookingIds = new Set();
const staleEventPattern = new RegExp(
  '^LISTBOOK-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-',
  'i'
);
const staleUserPattern = new RegExp(
  '^booking-list-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-',
  'i'
);

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const createUser = async () => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Booking List User',
    email: 'booking-list-' + testRunId + '-' + randomUUID() + '@example.com',
    passwordHash: 'test-only-password-hash',
    role: 'USER',
    testRunId,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await users.insertOne(user);
  userIds.add(user._id);
  return user;
};

const tokenFor = (user) =>
  jwt.sign(
    { userId: user._id.toString(), role: user.role },
    testJwtSecret,
    { expiresIn: '1h' }
  );

const createEvent = async (label, overrides = {}) => {
  const event = await Event.create({
    eventCode: ('LISTBOOK-' + testRunId + '-' + label).toUpperCase(),
    name: 'Booking List Event ' + label,
    venue: 'Booking List Venue',
    category: 'CONCERT',
    dateTime: dates.early,
    ticketPrice: 42.5,
    seatsAvailable: 20,
    ...overrides
  });

  eventIds.add(event._id);
  return event;
};

const createBooking = async (user, event, overrides = {}) => {
  const booking = await Booking.create({
    userId: user._id,
    eventId: event._id,
    tickets: 2,
    ticketPriceAtBooking: 42.5,
    ticketPrice: 42.5,
    totalPrice: 85,
    status: 'CONFIRMED',
    bookedAt: new Date(),
    cancelledAt: null,
    ...overrides
  });

  bookingIds.add(booking._id);
  return booking;
};

const listMyBookings = (user, query = {}) =>
  request(app)
    .get('/api/bookings/me')
    .set('Authorization', 'Bearer ' + tokenFor(user))
    .query(query);

const removeStaleFixtures = async () => {
  const database = getTestDatabase();
  const staleEvents = await database.collection('events')
    .find({ eventCode: { $regex: staleEventPattern } }, { projection: { _id: 1 } })
    .toArray();
  const staleUsers = await database.collection('users')
    .find({ email: { $regex: staleUserPattern } }, { projection: { _id: 1 } })
    .toArray();
  const staleEventIds = staleEvents.map(({ _id }) => _id);
  const staleUserIds = staleUsers.map(({ _id }) => _id);

  if (staleEventIds.length || staleUserIds.length) {
    await database.collection('bookings').deleteMany({
      $or: [
        { eventId: { $in: staleEventIds } },
        { userId: { $in: staleUserIds } }
      ]
    });
  }

  if (staleEventIds.length) {
    await database.collection('events').deleteMany({ _id: { $in: staleEventIds } });
  }

  if (staleUserIds.length) {
    await database.collection('users').deleteMany({ _id: { $in: staleUserIds } });
  }
};

const cleanupCurrentFixtures = async () => {
  const database = getTestDatabase();
  const bookingFilters = [];

  if (bookingIds.size) {
    bookingFilters.push({ _id: { $in: [...bookingIds] } });
  }

  if (eventIds.size) {
    bookingFilters.push({ eventId: { $in: [...eventIds] } });
  }

  if (userIds.size) {
    bookingFilters.push({ userId: { $in: [...userIds] } });
  }

  if (bookingFilters.length) {
    await database.collection('bookings').deleteMany({ $or: bookingFilters });
  }

  if (eventIds.size) {
    await database.collection('events').deleteMany({ _id: { $in: [...eventIds] } });
  }

  if (userIds.size) {
    await database.collection('users').deleteMany({ _id: { $in: [...userIds] } });
  }

  eventIds.clear();
  userIds.clear();
  bookingIds.clear();
};

describe('GET /api/bookings/me', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection('users');
    await Promise.all([initializeBookingIndexes(), initializeEventIndexes()]);
    await removeStaleFixtures();
  }, testTimeout);

  beforeEach(async () => {
    await cleanupCurrentFixtures();
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        await cleanupCurrentFixtures();
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('returns only the authenticated user’s bookings when ownership query parameters are supplied', async () => {
    const user = await createUser();
    const otherUser = await createUser();
    const ownEvent = await createEvent('own-booking');
    const otherEvent = await createEvent('other-booking');
    const ownBooking = await createBooking(user, ownEvent);
    await createBooking(otherUser, otherEvent);

    const response = await listMyBookings(user, {
      userId: otherUser._id.toString(),
      ownerId: otherUser._id.toString()
    });

    expect(response.status).toBe(200);
    expect(response.body.bookings.map(({ id }) => id)).toEqual([ownBooking._id.toString()]);
  }, testTimeout);

  it('rejects unauthenticated requests with HTTP 401', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  }, testTimeout);

  it('includes confirmed, cancelled, and past-event bookings with historical prices and populated event details', async () => {
    const user = await createUser();
    const currentEvent = await createEvent('confirmed', {
      imageUrl: 'https://example.com/booking-poster.png'
    });
    const pastEvent = await createEvent('past', { dateTime: dates.past });
    const confirmed = await createBooking(user, currentEvent, {
      tickets: 3,
      ticketPriceAtBooking: 35.25,
      ticketPrice: 35.25,
      totalPrice: 105.75,
      status: 'CONFIRMED',
      bookedAt: new Date(Date.now() - 60_000)
    });
    const cancelled = await createBooking(user, pastEvent, {
      tickets: 1,
      ticketPriceAtBooking: 12.5,
      ticketPrice: 12.5,
      totalPrice: 12.5,
      status: 'CANCELLED',
      bookedAt: new Date(Date.now() - 30_000),
      cancelledAt: new Date(Date.now() - 10_000)
    });

    const response = await listMyBookings(user);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    expect(response.body.bookings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: confirmed._id.toString(),
        status: 'CONFIRMED',
        ticketPriceAtBooking: 35.25,
        totalPrice: 105.75,
        event: expect.objectContaining({
          id: currentEvent._id.toString(),
          eventCode: currentEvent.eventCode,
          name: currentEvent.name,
          venue: currentEvent.venue,
          category: currentEvent.category,
          imageUrl: currentEvent.imageUrl
        })
      }),
      expect.objectContaining({
        id: cancelled._id.toString(),
        status: 'CANCELLED',
        ticketPriceAtBooking: 12.5,
        cancelledAt: expect.any(String),
        event: expect.objectContaining({
          id: pastEvent._id.toString(),
          eventCode: pastEvent.eventCode
        })
      })
    ]));
  }, testTimeout);

  it('returns bookings by bookedAt descending and then ID descending', async () => {
    const user = await createUser();
    const [newerId, tiedId, olderId] = Array.from(
      { length: 3 }, () => new mongoose.Types.ObjectId()
    ).sort((a, b) => a.toString().localeCompare(b.toString()));
    const olderEvent = await createEvent('older');
    const newerEvent = await createEvent('newer');
    const older = await createBooking(user, olderEvent, {
      _id: olderId,
      bookedAt: new Date('2024-01-01T10:00:00.000Z')
    });
    const newer = await createBooking(user, newerEvent, {
      _id: newerId,
      bookedAt: new Date('2024-01-02T10:00:00.000Z')
    });
    const tied = await createBooking(user, newerEvent, {
      _id: tiedId,
      bookedAt: newer.bookedAt
    });

    const response = await listMyBookings(user);

    expect(response.status).toBe(200);
    expect(response.body.bookings.map(({ id }) => id)).toEqual([
      tied._id.toString(),
      newer._id.toString(),
      older._id.toString()
    ]);
  }, testTimeout);

  it('keeps historical booking details accessible after its event is archived', async () => {
    const user = await createUser();
    const event = await createEvent('archived-history', {
      imageUrl: 'https://example.com/archived-history.png'
    });
    const booking = await createBooking(user, event, {
      status: 'CANCELLED',
      cancelledAt: new Date()
    });
    await getTestDatabase().collection('events').updateOne(
      { _id: event._id },
      { $set: { archived: true } }
    );

    const response = await listMyBookings(user);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toContainEqual(expect.objectContaining({
      id: booking._id.toString(),
      status: 'CANCELLED',
      event: expect.objectContaining({
        id: event._id.toString(),
        eventCode: event.eventCode,
        name: event.name,
        imageUrl: event.imageUrl
      })
    }));
  }, testTimeout);

  it('returns an empty bookings array when the user has no bookings', async () => {
    const user = await createUser();

    const response = await listMyBookings(user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  }, testTimeout);
});
