import { randomUUID } from 'node:crypto';

import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import Booking, { initializeBookingIndexes } from '../../src/modules/bookings/booking.model.js';
import Event, { initializeEventIndexes } from '../../src/modules/events/event.model.js';
import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase
} from '../helpers/testDb.js';
import { createRelativeEventDates } from '../helpers/eventFixtures.js';
import { malformedInventoryCases, setInventoryFixture } from '../helpers/inventoryFixtures.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = 'booking-cancel-integration-test-' + randomUUID();
const dates = createRelativeEventDates();
const eventIds = new Set();
const userIds = new Set();
const bookingIds = new Set();
const staleEventPattern = new RegExp(
  '^CANCELBOOK-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-',
  'i'
);
const staleUserPattern = new RegExp(
  '^booking-cancel-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-',
  'i'
);

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const createUser = async (role = 'USER') => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Booking Cancel User',
    email: 'booking-cancel-' + testRunId + '-' + randomUUID() + '@example.com',
    passwordHash: 'test-only-password-hash',
    role,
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
    eventCode: ('CANCELBOOK-' + testRunId + '-' + label).toUpperCase(),
    name: 'Booking Cancel Event ' + label,
    venue: 'Cancellation Venue',
    category: 'CONCERT',
    dateTime: dates.early,
    ticketPrice: 39.75,
    seatsAvailable: 8,
    ...overrides
  });

  eventIds.add(event._id);
  return event;
};

const createBooking = async (user, event, overrides = {}) => {
  const booking = await Booking.create({
    userId: user._id,
    eventId: event._id,
    tickets: 3,
    ticketPriceAtBooking: 39.75,
    ticketPrice: 39.75,
    totalPrice: 119.25,
    status: 'CONFIRMED',
    bookedAt: new Date(Date.now() - 60_000),
    cancelledAt: null,
    ...overrides
  });

  bookingIds.add(booking._id);
  return booking;
};

const cancelBooking = (user, bookingId) => {
  const req = request(app).post('/api/bookings/' + bookingId + '/cancel');

  if (user) {
    req.set('Authorization', 'Bearer ' + tokenFor(user));
  }

  return req.send({});
};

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

describe('POST /api/bookings/:id/cancel', () => {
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

  it('cancels the owner’s booking, restores seats, and preserves its price and record', async () => {
    const user = await createUser();
    const event = await createEvent('success', { seatsAvailable: 5 });
    const booking = await createBooking(user, event, {
      ticketPriceAtBooking: 24.5,
      ticketPrice: 24.5,
      totalPrice: 73.5
    });
    const start = Date.now();

    const response = await cancelBooking(user, booking._id);

    const end = Date.now();
    const storedBooking = await Booking.findById(booking._id).lean();
    const storedEvent = await Event.findById(event._id).lean();

    expect(response.status).toBe(200);
    expect(storedBooking).toMatchObject({
      _id: booking._id,
      userId: user._id,
      eventId: event._id,
      tickets: 3,
      ticketPriceAtBooking: 24.5,
      ticketPrice: 24.5,
      totalPrice: 73.5,
      status: 'CANCELLED'
    });
    expect(storedBooking.cancelledAt).toBeInstanceOf(Date);
    expect(storedBooking.cancelledAt.getTime()).toBeGreaterThanOrEqual(start);
    expect(storedBooking.cancelledAt.getTime()).toBeLessThanOrEqual(end);
    expect(storedEvent.seatsAvailable).toBe(8);
  }, testTimeout);

  it('requires authentication', async () => {
    const user = await createUser();
    const event = await createEvent('unauthenticated');
    const booking = await createBooking(user, event);

    expect((await cancelBooking(null, booking._id)).status).toBe(401);
    expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(8);
  }, testTimeout);

  it('forbids another user from cancelling the booking', async () => {
    const owner = await createUser();
    const otherUser = await createUser();
    const event = await createEvent('not-owner');
    const booking = await createBooking(owner, event);

    expect((await cancelBooking(otherUser, booking._id)).status).toBe(403);
    expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(8);
  }, testTimeout);

  it('rejects an invalid booking ID with HTTP 400', async () => {
    const user = await createUser();

    expect((await cancelBooking(user, 'not-an-object-id')).status).toBe(400);
  }, testTimeout);

  it('returns 404 for a missing booking', async () => {
    const user = await createUser();
    const missingId = new mongoose.Types.ObjectId();

    expect((await cancelBooking(user, missingId)).status).toBe(404);
  }, testTimeout);

  it('rejects an already cancelled booking without changing inventory', async () => {
    const user = await createUser();
    const event = await createEvent('already-cancelled');
    const cancelledAt = new Date(Date.now() - 1_000);
    const booking = await createBooking(user, event, {
      status: 'CANCELLED',
      cancelledAt
    });

    expect((await cancelBooking(user, booking._id)).status).toBe(409);
    expect((await Booking.findById(booking._id).lean()).cancelledAt).toEqual(cancelledAt);
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(8);
  }, testTimeout);

  it.each(['at start time', 'after start time'])('rejects cancellation %s without mutation', async (when) => {
    const user = await createUser();
    const startTime = new Date();
    const event = await createEvent('started-' + when.replaceAll(' ', '-'), {
      dateTime: when === 'at start time' ? startTime : dates.past
    });
    const booking = await createBooking(user, event);

    expect((await cancelBooking(user, booking._id)).status).toBe(409);
    expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(8);
  }, testTimeout);

  it('cancels only the selected booking for a user with multiple bookings', async () => {
    const user = await createUser();
    const event = await createEvent('independent', { seatsAvailable: 2 });
    const selected = await createBooking(user, event, { tickets: 2, totalPrice: 79.5 });
    const other = await createBooking(user, event, { tickets: 4, totalPrice: 159 });

    expect((await cancelBooking(user, selected._id)).status).toBe(200);
    expect((await Booking.findById(selected._id).lean()).status).toBe('CANCELLED');
    expect((await Booking.findById(other._id).lean()).status).toBe('CONFIRMED');
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(4);
  }, testTimeout);

  it('restores seats only once when cancellation requests race', async () => {
    const user = await createUser();
    const event = await createEvent('race', { seatsAvailable: 5 });
    const booking = await createBooking(user, event, { tickets: 3 });

    const responses = await Promise.all([
      cancelBooking(user, booking._id),
      cancelBooking(user, booking._id)
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect((await Booking.findById(booking._id).lean()).status).toBe('CANCELLED');
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(8);
  }, testTimeout);

  it('rejects seat restoration that would exceed the safe integer limit', async () => {
    const user = await createUser();
    const inventory = Number.MAX_SAFE_INTEGER - 1;
    const event = await createEvent('restore-overflow', { seatsAvailable: inventory });
    const booking = await createBooking(user, event, { tickets: 3 });

    const response = await cancelBooking(user, booking._id);

    expect(response.status).toBe(409);
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(inventory);
    expect((await Booking.findById(booking._id).lean())).toMatchObject({
      status: 'CONFIRMED',
      cancelledAt: null,
      tickets: 3
    });
  }, testTimeout);

  it.each(malformedInventoryCases)(
    'rejects cancellation with persisted inventory containing %s without changing history',
    async (_, inventory) => {
      const user = await createUser();
      const event = await createEvent('malformed-' + randomUUID());
      const booking = await createBooking(user, event, {
        ticketPriceAtBooking: 24.5,
        ticketPrice: 24.5,
        totalPrice: 73.5
      });
      const database = getTestDatabase();
      const beforeEvent = await setInventoryFixture(event._id, inventory);
      const beforeBooking = await database.collection('bookings').findOne({ _id: booking._id });

      const response = await cancelBooking(user, booking._id);

      expect(response.status).toBe(409);
      expect(await database.collection('events').findOne({ _id: event._id })).toEqual(beforeEvent);
      expect(await database.collection('bookings').findOne({ _id: booking._id })).toEqual(beforeBooking);
      expect(await database.collection('bookings').countDocuments({ eventId: event._id })).toBe(1);
    },
    testTimeout
  );

  it('conserves inventory and booking history when cancellation races with a new booking', async () => {
    const owner = await createUser();
    const buyer = await createUser();
    const event = await createEvent('cancel-book-race', { seatsAvailable: 5 });
    const booking = await createBooking(owner, event, {
      ticketPriceAtBooking: 24.5,
      ticketPrice: 24.5,
      totalPrice: 73.5
    });
    const beforeBooking = await Booking.findById(booking._id).lean();

    const [cancellation, purchase] = await Promise.all([
      cancelBooking(owner, booking._id),
      request(app).post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${tokenFor(buyer)}`)
        .send({ tickets: 2 })
    ]);

    expect(cancellation.status).toBe(200);
    expect(purchase.status).toBe(201);
    const storedEvent = await Event.findById(event._id).lean();
    const storedBookings = await Booking.find({ eventId: event._id }).lean();
    expect(storedBookings).toHaveLength(2);
    expect(storedBookings.find(record => record._id.equals(booking._id))).toEqual({
      ...beforeBooking,
      status: 'CANCELLED',
      cancelledAt: expect.any(Date),
      updatedAt: expect.any(Date)
    });
    const confirmed = storedBookings.filter(record => record.status === 'CONFIRMED');
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]).toMatchObject({
      userId: buyer._id,
      tickets: 2,
      ticketPriceAtBooking: 39.75,
      totalPrice: 79.5
    });
    expect(purchase.body.booking.id).toBe(confirmed[0]._id.toString());
    expect(storedEvent.seatsAvailable).toBe(6);
    expect(storedEvent.seatsAvailable + confirmed.reduce((sum, record) => sum + record.tickets, 0))
      .toBe(8);
  }, testTimeout);

  it('preserves restored inventory and historical details when cancellation races with deletion', async () => {
    const owner = await createUser();
    const admin = await createUser('ADMIN');
    const event = await createEvent('cancel-delete-race', {
      seatsAvailable: 5,
      imageUrl: 'https://example.com/cancellation-race.png'
    });
    const booking = await createBooking(owner, event, {
      ticketPriceAtBooking: 24.5,
      ticketPrice: 24.5,
      totalPrice: 73.5
    });
    const beforeBooking = await Booking.findById(booking._id).lean();

    const [cancellation, deletion] = await Promise.all([
      cancelBooking(owner, booking._id),
      request(app).delete(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${tokenFor(admin)}`)
    ]);

    expect(cancellation.status).toBe(200);
    expect([204, 409]).toContain(deletion.status);
    const storedEvent = await Event.findById(event._id).lean();
    expect(storedEvent).not.toBeNull();
    expect(storedEvent.seatsAvailable).toBe(8);
    expect(storedEvent.archived).toBe(deletion.status === 204);
    expect(storedEvent.deletedAt).toEqual(deletion.status === 204 ? expect.any(Date) : null);
    expect(await Booking.findById(booking._id).lean()).toEqual({
      ...beforeBooking,
      status: 'CANCELLED',
      cancelledAt: expect.any(Date),
      updatedAt: expect.any(Date)
    });
    expect(await Booking.countDocuments({ eventId: event._id })).toBe(1);
    expect(await Booking.countDocuments({ eventId: event._id, status: 'CONFIRMED' })).toBe(0);

    const history = await request(app).get('/api/bookings/me')
      .set('Authorization', `Bearer ${tokenFor(owner)}`);
    expect(history.status).toBe(200);
    expect(history.body.bookings).toHaveLength(1);
    expect(history.body.bookings[0]).toMatchObject({
      id: booking._id.toString(),
      status: 'CANCELLED',
      tickets: 3,
      ticketPriceAtBooking: 24.5,
      totalPrice: 73.5,
      event: {
        id: event._id.toString(),
        name: event.name,
        imageUrl: event.imageUrl,
        seatsAvailable: 8
      }
    });
  }, testTimeout);

  it('rolls back booking status and inventory if seat restoration fails', async () => {
    const user = await createUser();
    const event = await createEvent('rollback', { seatsAvailable: 5 });
    const booking = await createBooking(user, event);
    const collectionPrototype = mongoose.mongo.Collection.prototype;
    let injectedFailure = false;
    const updateSpies = ['updateOne', 'findOneAndUpdate'].map((method) => {
      const originalUpdate = collectionPrototype[method];

      return vi.spyOn(collectionPrototype, method).mockImplementation(
        async function (filter, update, options) {
          const result = await originalUpdate.call(this, filter, update, options);
          const isTargetEvent = this.namespace.endsWith('.events') &&
            filter?._id?.equals?.(event._id);

          if (isTargetEvent && update?.$inc?.seatsAvailable > 0) {
            injectedFailure = options?.session?.inTransaction() === true;
            throw new Error('Test-only seat restoration failure.');
          }

          return result;
        }
      );
    });

    try {
      const response = await cancelBooking(user, booking._id);
      expect(injectedFailure).toBe(true);
      expect(response.status).toBe(500);
    } finally {
      updateSpies.forEach((spy) => spy.mockRestore());
    }

    expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
    expect((await Event.findById(event._id).lean()).seatsAvailable).toBe(5);
  }, testTimeout);
});
