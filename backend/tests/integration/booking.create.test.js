import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import Event from '../../src/modules/events/event.model.js';
import { malformedInventoryCases, setInventoryFixture } from '../helpers/inventoryFixtures.js';
import { cleanupOwnedEventFixtures, createRelativeEventDates } from '../helpers/eventFixtures.js';
import { connectTestDB, disconnectTestDB, getTestDatabase } from '../helpers/testDb.js';

const testRunId = randomUUID();
const secret = randomUUID();
const dates = createRelativeEventDates();
const eventIds = new Set();
const userIds = new Set();
let app;
let bookings;

async function createUser() {
  const _id = new mongoose.Types.ObjectId();
  userIds.add(_id);
  await getTestDatabase().collection('users').insertOne({
    _id, name: 'Booking User', role: 'USER', testRunId,
    email: `booking-${_id}@example.com`, passwordHash: 'test-only'
  });
  return _id;
}

async function createEvent(overrides = {}) {
  const _id = new mongoose.Types.ObjectId();
  eventIds.add(_id);
  return Event.create({
    _id, eventCode: `BOOK-${testRunId}-${_id}`, name: 'Booking Event',
    venue: 'Test Venue', category: 'CONCERT', dateTime: dates.early,
    ticketPrice: 0.1, seatsAvailable: 5, ...overrides
  });
}

function book(eventId, body, userId) {
  const req = request(app).post(`/api/events/${eventId}/book`);
  if (userId) {
    const token = jwt.sign({ userId: userId.toString(), role: 'USER' }, secret, { expiresIn: '1h' });
    req.set('Authorization', `Bearer ${token}`);
  }
  return req.send(body);
}

async function expectInventory(event, seats, bookingCount) {
  const stored = await Event.findById(event._id).lean();
  expect(stored.seatsAvailable).toBe(seats);
  expect(await bookings.countDocuments({ eventId: event._id })).toBe(bookingCount);
}

describe('POST /api/events/:id/book', { timeout: 30_000 }, () => {
  beforeAll(async () => {
    vi.stubEnv('JWT_SECRET', secret);
    ({ default: app } = await import('../../src/app.js'));
    await connectTestDB();
    bookings = getTestDatabase().collection('bookings');
    await Event.init();
  }, 30_000);

  afterEach(async () => {
    const db = getTestDatabase();
    await db.collection('bookings').deleteMany({
      $or: [{ eventId: { $in: [...eventIds] } }, { userId: { $in: [...userIds] } }]
    });
    await cleanupOwnedEventFixtures({ testRunId, eventIds });
    userIds.clear();
  }, 30_000);

  afterAll(async () => {
    vi.unstubAllEnvs();
    await disconnectTestDB();
  }, 30_000);

  it('confirms the booking, snapshots the price, and deducts the requested seats', async () => {
    const userId = await createUser();
    const event = await createEvent();
    const start = Date.now();
    const response = await book(event.id, { tickets: 3 }, userId);
    const end = Date.now();

    expect(response.status).toBe(201);
    const stored = await bookings.findOne({ userId, eventId: event._id });
    expect(stored).toMatchObject({
      tickets: 3, status: 'CONFIRMED', ticketPrice: 0.1, totalPrice: 0.3,
      bookedAt: expect.any(Date)
    });
    expect(stored.bookedAt.getTime()).toBeGreaterThanOrEqual(start);
    expect(stored.bookedAt.getTime()).toBeLessThanOrEqual(end);
    expect(response.body.booking).toMatchObject({
      id: stored._id.toString(), status: 'CONFIRMED', tickets: 3, totalPrice: 0.3
    });
    await expectInventory(event, 2, 1);
  });

  it('allows booking the entire remaining inventory', async () => {
    const event = await createEvent();
    expect((await book(event.id, { tickets: 5 }, await createUser())).status).toBe(201);
    await expectInventory(event, 0, 1);
  });

  it('keeps separate bookings at the prices in effect when each was made', async () => {
    const event = await createEvent();
    const userId = await createUser();
    const first = await book(event.id, { tickets: 2 }, userId);
    expect(first.status).toBe(201);
    await Event.updateOne({ _id: event._id }, { $set: { ticketPrice: 1.25 } });
    const second = await book(event.id, { tickets: 2 }, userId);
    expect(second.status).toBe(201);
    expect(second.body.booking.id).not.toBe(first.body.booking.id);
    for (const [response, ticketPrice, totalPrice] of [[first, 0.1, 0.2], [second, 1.25, 2.5]]) {
      const stored = await bookings.findOne({ _id: new mongoose.Types.ObjectId(response.body.booking.id) });
      expect(stored).toMatchObject({ ticketPrice, totalPrice, tickets: 2 });
    }
    await expectInventory(event, 1, 2);
  });

  it.each([
    ['zero', { tickets: 0 }], ['negative', { tickets: -1 }],
    ['fractional', { tickets: 1.5 }], ['string', { tickets: '2' }],
    ['missing', {}], ['unsafe integer', { tickets: Number.MAX_SAFE_INTEGER + 1 }]
  ])('rejects a %s ticket quantity with 400', async (_, body) => {
    const event = await createEvent();
    const response = await book(event.id, body, await createUser());
    expect(response.status).toBe(400);
    await expectInventory(event, 5, 0);
  });

  it.each([
    ['fractional', 1.5],
    ['unsafe integer', Number.MAX_SAFE_INTEGER + 1],
    ...malformedInventoryCases
  ])('rejects booking against persisted %s inventory without changing records', async (_, inventory) => {
    const event = await createEvent();
    const userId = await createUser();
    const rawEvents = getTestDatabase().collection('events');
    const before = await setInventoryFixture(event._id, inventory);

    const response = await book(event.id, { tickets: 1 }, userId);

    expect(response.status).toBe(409);
    expect(await rawEvents.findOne({ _id: event._id })).toEqual(before);
    expect(await bookings.countDocuments({ eventId: event._id, userId })).toBe(0);
    expect(await bookings.countDocuments({ eventId: event._id })).toBe(0);
  });

  it.each([
    ['negative', -1],
    ['fractional paise', 1.001],
    ['not a number', Number.NaN],
    ['infinite', Number.POSITIVE_INFINITY],
    ['nonnumeric', 'not-a-price'],
    ['null', null],
    ['unsafe in paise', 100_000_000_000_000]
  ])('rejects a persisted %s ticket price and rolls back seat deduction', async (_, ticketPrice) => {
    const event = await createEvent();
    const userId = await createUser();
    const events = getTestDatabase().collection('events');
    await events.updateOne({ _id: event._id }, { $set: { ticketPrice } });
    const before = await events.findOne({ _id: event._id });

    const response = await book(event.id, { tickets: 1 }, userId);

    expect(response.status).toBe(409);
    expect(await events.findOne({ _id: event._id })).toEqual(before);
    await expectInventory(event, 5, 0);
  });

  it('rejects an overflowing total when the unit price in paise is safe', async () => {
    const ticketPrice = 50_000_000_000_000;
    const event = await createEvent({ ticketPrice });
    const userId = await createUser();
    const events = getTestDatabase().collection('events');
    const before = await events.findOne({ _id: event._id });
    expect(Number.isSafeInteger(ticketPrice * 100)).toBe(true);
    expect(Number.isSafeInteger(ticketPrice * 100 * 2)).toBe(false);

    expect((await book(event.id, { tickets: 2 }, userId)).status).toBe(400);
    expect(await events.findOne({ _id: event._id })).toEqual(before);
    await expectInventory(event, 5, 0);
  });

  it('retries a transient failure after writing a booking and commits exactly once', async () => {
    const event = await createEvent();
    const userId = await createUser();
    const driver = mongoose.mongo.Collection.prototype;
    let transactionalWrites = 0;
    let injectedFailures = 0;
    const spies = ['insertOne', 'insertMany'].map(method => {
      const insert = driver[method];
      return vi.spyOn(driver, method).mockImplementation(async function (docs, options) {
        const result = await insert.call(this, docs, options);
        const batch = Array.isArray(docs) ? docs : [docs];
        if (this.namespace === bookings.namespace && batch.some(doc => event._id.equals(doc.eventId))) {
          expect(options?.session?.inTransaction()).toBe(true);
          transactionalWrites++;
          if (injectedFailures === 0) {
            injectedFailures++;
            const error = new mongoose.mongo.MongoServerError({
              message: 'Test-only transient booking failure', code: 112
            });
            error.addErrorLabel('TransientTransactionError');
            throw error;
          }
        }
        return result;
      });
    });
    try {
      const response = await book(event.id, { tickets: 2 }, userId);
      expect(response.status).toBe(201);
      expect(injectedFailures).toBe(1);
      expect(transactionalWrites).toBe(2);
      const stored = await bookings.findOne({ eventId: event._id, userId });
      expect(stored).toMatchObject({ tickets: 2, status: 'CONFIRMED', totalPrice: 0.2 });
      expect(response.body.booking.id).toBe(stored._id.toString());
      await expectInventory(event, 3, 1);
    } finally {
      spies.forEach(spy => spy.mockRestore());
    }
  });

  it.each([
    ['invalid-id', 400], [new mongoose.Types.ObjectId().toString(), 404]
  ])('rejects event ID %s with %i', async (id, status) => {
    const other = await createEvent();
    const userId = await createUser();
    expect((await book(id, { tickets: 1 }, userId)).status).toBe(status);
    expect(await bookings.countDocuments({ userId })).toBe(0);
    await expectInventory(other, 5, 0);
  });

  it('requires authentication before reserving seats', async () => {
    const event = await createEvent();
    expect((await book(event.id, { tickets: 1 })).status).toBe(401);
    await expectInventory(event, 5, 0);
  });

  it.each([['sold out', 0], ['insufficient seats', 1]])('rejects %s with 409', async (_, seats) => {
    const event = await createEvent({ seatsAvailable: seats });
    expect((await book(event.id, { tickets: 2 }, await createUser())).status).toBe(409);
    await expectInventory(event, seats, 0);
  });

  it.each(['at the start time', 'after the start time'])('rejects booking %s', async (when) => {
    const now = new Date();
    const event = await createEvent({ dateTime: when === 'at the start time' ? now : dates.past });
    const userId = await createUser();
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(now);
      expect((await book(event.id, { tickets: 1 }, userId)).status).toBe(409);
    } finally {
      vi.useRealTimers();
    }
    await expectInventory(event, 5, 0);
  });

  it('confirms only the requests that fit when buyers compete for the last seats', async () => {
    const event = await createEvent({ seatsAvailable: 4 });
    const buyers = await Promise.all([createUser(), createUser(), createUser()]);
    const responses = await Promise.all(buyers.map(id => book(event.id, { tickets: 2 }, id)));
    expect(responses.map(r => r.status).sort()).toEqual([201, 201, 409]);
    for (const [i, response] of responses.entries()) {
      expect(await bookings.countDocuments({ eventId: event._id, userId: buyers[i] }))
        .toBe(response.status === 201 ? 1 : 0);
    }
    await expectInventory(event, 0, 2);
  });

  it('rolls back the booking and seats when the booking write fails before commit', async () => {
    const event = await createEvent();
    const userId = await createUser();
    const driver = mongoose.mongo.Collection.prototype;
    let failedTransactionalWrite = false;
    const spies = ['insertOne', 'insertMany'].map(method => {
      const insert = driver[method];
      return vi.spyOn(driver, method).mockImplementation(async function (docs, options) {
        const result = await insert.call(this, docs, options);
        const batch = Array.isArray(docs) ? docs : [docs];
        if (this.namespace === bookings.namespace && batch.some(doc => event._id.equals(doc.eventId))) {
          failedTransactionalWrite = options?.session?.inTransaction() === true;
          throw new Error('Test-only booking write failure');
        }
        return result;
      });
    });
    try {
      const response = await book(event.id, { tickets: 2 }, userId);
      expect(failedTransactionalWrite).toBe(true);
      expect(response.status).toBe(500);
    } finally {
      spies.forEach(spy => spy.mockRestore());
    }
    await expectInventory(event, 5, 0);
  });
});
