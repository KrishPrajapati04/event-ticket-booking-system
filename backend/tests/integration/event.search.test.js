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
const testJwtSecret = `event-search-integration-test-${randomUUID()}`;
const createdEventIds = new Set();
const createdEventCodes = new Set();
const dates = createRelativeEventDates();

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const createTestUser = async (role = 'USER') => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: `${role} Event Search User`,
    email: `event-search-${testRunId}-${randomUUID()}@example.com`,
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
    eventCode: `SEARCH-${testRunId}-${label}`.toUpperCase(),
    name: `Search Event ${label}`,
    venue: 'Search Venue',
    category: 'CONCERT',
    dateTime: dates.early,
    ticketPrice: 25.5,
    seatsAvailable: 100,
    ...overrides
  });

  createdEventIds.add(event._id);
  createdEventCodes.add(event.eventCode);
  return event;
};

const searchEvents = (user, query = {}) =>
  request(app)
    .get('/api/events/search')
    .set('Authorization', `Bearer ${tokenFor(user)}`)
    .query(query);

const eventCodes = (response) =>
  response.body.events.map((event) => event.eventCode);

describe('GET /api/events/search', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection('users');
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

  it('allows authenticated access', async () => {
    const user = await createTestUser();
    await createEventFixture('authenticated');

    const response = await searchEvents(user);

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual(expect.any(Array));
  }, testTimeout);

  it('rejects unauthenticated access with HTTP 401', async () => {
    const response = await request(app).get('/api/events/search');

    expect(response.status).toBe(401);
  }, testTimeout);

  it('matches event names case-insensitively and partially', async () => {
    const user = await createTestUser();
    const matchingEvent = await createEventFixture('name-match', {
      name: 'Summer Jazz Festival'
    });
    const otherEvent = await createEventFixture('name-other', {
      name: 'Winter Opera Night'
    });

    const response = await searchEvents(user, { name: 'JAZZ' });

    expect(eventCodes(response)).toContain(matchingEvent.eventCode);
    expect(eventCodes(response)).not.toContain(otherEvent.eventCode);
  }, testTimeout);

  it('matches venues case-insensitively and partially', async () => {
    const user = await createTestUser();
    const matchingEvent = await createEventFixture('venue-match', {
      venue: 'Madison Square Garden'
    });
    const otherEvent = await createEventFixture('venue-other', {
      venue: 'City Opera House'
    });

    const response = await searchEvents(user, { venue: 'sQuArE' });

    expect(eventCodes(response)).toContain(matchingEvent.eventCode);
    expect(eventCodes(response)).not.toContain(otherEvent.eventCode);
  }, testTimeout);

  it('matches categories case-insensitively and exactly', async () => {
    const user = await createTestUser();
    const matchingEvent = await createEventFixture('category-match', {
      category: 'CONCERT'
    });
    const partialMatchEvent = await createEventFixture('category-partial', {
      category: 'CONCERTS'
    });

    const response = await searchEvents(user, { category: 'concert' });

    expect(eventCodes(response)).toContain(matchingEvent.eventCode);
    expect(eventCodes(response)).not.toContain(partialMatchEvent.eventCode);
  }, testTimeout);

  it('applies inclusive date bounds, including individual bounds', async () => {
    const user = await createTestUser();
    const earlyEvent = await createEventFixture('date-early', {
      dateTime: dates.early
    });
    const beforeMiddle = await createEventFixture('date-before-middle', {
      dateTime: new Date(dates.middle.getTime() - 1)
    });
    const middleEvent = await createEventFixture('date-middle', {
      dateTime: dates.middle
    });
    const afterMiddle = await createEventFixture('date-after-middle', {
      dateTime: new Date(dates.middle.getTime() + 1)
    });
    const lateEvent = await createEventFixture('date-late', {
      dateTime: dates.late
    });
    const afterLate = await createEventFixture('date-after-late', {
      dateTime: new Date(dates.late.getTime() + 1)
    });

    const startOnlyResponse = await searchEvents(user, {
      startDate: dates.middle.toISOString()
    });
    const endOnlyResponse = await searchEvents(user, {
      endDate: dates.middle.toISOString()
    });
    const boundedResponse = await searchEvents(user, {
      startDate: dates.middle.toISOString(),
      endDate: dates.late.toISOString()
    });

    expect(eventCodes(startOnlyResponse)).toEqual([
      middleEvent.eventCode,
      afterMiddle.eventCode,
      lateEvent.eventCode,
      afterLate.eventCode
    ]);
    expect(eventCodes(endOnlyResponse)).toEqual([
      earlyEvent.eventCode,
      beforeMiddle.eventCode,
      middleEvent.eventCode
    ]);
    expect(eventCodes(boundedResponse)).toEqual([
      middleEvent.eventCode,
      afterMiddle.eventCode,
      lateEvent.eventCode
    ]);
  }, testTimeout);

  it.each(['start only', 'end only', 'both'])(
    'applies date-only UTC day boundaries with %s bounds',
    async bounds => {
      const user = await createTestUser();
      const day = dates.middle.toISOString().slice(0, 10);
      const midnight = new Date(`${day}T00:00:00.000Z`).getTime();
      const fixtures = [];
      for (const [label, offset] of [
        ['previous-day', -1],
        ['midnight', 0],
        ['midday', 43_200_000],
        ['final-millisecond', 86_399_999],
        ['following-day', 86_400_000]
      ]) {
        fixtures.push(await createEventFixture(label, { dateTime: new Date(midnight + offset) }));
      }
      const query = {};
      if (bounds !== 'end only') query.startDate = day;
      if (bounds !== 'start only') query.endDate = day;

      const response = await searchEvents(user, query);

      const expected = bounds === 'start only' ? fixtures.slice(1)
        : bounds === 'end only' ? fixtures.slice(0, 4) : fixtures.slice(1, 4);
      expect(response.status).toBe(200);
      expect(eventCodes(response)).toEqual(expected.map(event => event.eventCode));
    },
    testTimeout
  );

  it('applies inclusive price bounds, including individual bounds', async () => {
    const user = await createTestUser();
    const lowPriceEvent = await createEventFixture('price-low', {
      ticketPrice: 10
    });
    const middlePriceEvent = await createEventFixture('price-middle', {
      ticketPrice: 20
    });
    const highPriceEvent = await createEventFixture('price-high', {
      ticketPrice: 30
    });

    const minOnlyResponse = await searchEvents(user, { minPrice: '20' });
    const maxOnlyResponse = await searchEvents(user, { maxPrice: '20' });
    const boundedResponse = await searchEvents(user, {
      minPrice: '20',
      maxPrice: '30'
    });

    expect(eventCodes(minOnlyResponse)).toEqual([
      middlePriceEvent.eventCode,
      highPriceEvent.eventCode
    ]);
    expect(eventCodes(maxOnlyResponse)).toEqual([
      lowPriceEvent.eventCode,
      middlePriceEvent.eventCode
    ]);
    expect(eventCodes(boundedResponse)).toEqual([
      middlePriceEvent.eventCode,
      highPriceEvent.eventCode
    ]);
  }, testTimeout);

  it('combines filters using AND logic', async () => {
    const user = await createTestUser();
    const matchingEvent = await createEventFixture('combined-match', {
      name: 'Jazz Under Stars',
      venue: 'Open Air Hall',
      category: 'MUSIC',
      dateTime: dates.middle,
      ticketPrice: 40
    });
    const nameOnlyEvent = await createEventFixture('combined-name-only', {
      name: 'Jazz Under Stars',
      venue: 'Different Venue',
      category: 'MUSIC',
      dateTime: dates.middle,
      ticketPrice: 40
    });

    const response = await searchEvents(user, {
      name: 'jazz',
      venue: 'hall',
      category: 'music',
      startDate: dates.early.toISOString(),
      endDate: dates.late.toISOString(),
      minPrice: '40',
      maxPrice: '40'
    });

    expect(eventCodes(response)).toEqual([matchingEvent.eventCode]);
    expect(eventCodes(response)).not.toContain(nameOnlyEvent.eventCode);
  }, testTimeout);

  it('returns all upcoming events when filters are empty', async () => {
    const user = await createTestUser();
    const pastEvent = await createEventFixture('empty-past', {
      dateTime: dates.past
    });
    const earlyEvent = await createEventFixture('empty-early', {
      dateTime: dates.early
    });
    const lateEvent = await createEventFixture('empty-late', {
      dateTime: dates.late
    });

    const response = await searchEvents(user, {});

    expect(eventCodes(response)).toContain(earlyEvent.eventCode);
    expect(eventCodes(response)).toContain(lateEvent.eventCode);
    expect(eventCodes(response)).not.toContain(pastEvent.eventCode);
  }, testTimeout);

  it('returns an empty array when no events match', async () => {
    const user = await createTestUser();
    await createEventFixture('no-match');

    const response = await searchEvents(user, { name: 'does-not-exist' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  }, testTimeout);

  it('excludes past events but includes sold-out upcoming events', async () => {
    const user = await createTestUser();
    const pastEvent = await createEventFixture('visibility-past', {
      dateTime: dates.past,
      seatsAvailable: 50
    });
    const soldOutEvent = await createEventFixture('visibility-sold-out', {
      dateTime: dates.middle,
      seatsAvailable: 0
    });

    const response = await searchEvents(user);

    expect(eventCodes(response)).toContain(soldOutEvent.eventCode);
    expect(eventCodes(response)).not.toContain(pastEvent.eventCode);
  }, testTimeout);

  it('sorts matching events by dateTime ascending and then ID ascending', async () => {
    const user = await createTestUser();
    const [lateId, middleId, tiedId, earlyId] = Array.from(
      { length: 4 }, () => new mongoose.Types.ObjectId()
    ).sort((a, b) => a.toString().localeCompare(b.toString()));
    const lateEvent = await createEventFixture('sort-late', {
      _id: lateId,
      dateTime: dates.late
    });
    const earlyEvent = await createEventFixture('sort-early', {
      _id: earlyId,
      dateTime: dates.early
    });
    const tiedEvent = await createEventFixture('sort-tied', {
      _id: tiedId,
      dateTime: dates.middle
    });
    const middleEvent = await createEventFixture('sort-middle', {
      _id: middleId,
      dateTime: dates.middle
    });

    const response = await searchEvents(user);

    expect(response.status).toBe(200);
    expect(eventCodes(response)).toEqual([
      earlyEvent.eventCode,
      middleEvent.eventCode,
      tiedEvent.eventCode,
      lateEvent.eventCode
    ]);
  }, testTimeout);

  it.each([
    { description: 'an invalid start date', query: { startDate: 'not-a-date' } },
    { description: 'an invalid end date', query: { endDate: 'not-a-date' } },
    { description: 'an invalid minimum price', query: { minPrice: 'not-a-price' } },
    { description: 'an invalid maximum price', query: { maxPrice: 'not-a-price' } },
    {
      description: 'a reversed date range',
      query: {
        startDate: dates.late.toISOString(),
        endDate: dates.early.toISOString()
      }
    },
    {
      description: 'a reversed price range',
      query: { minPrice: '30', maxPrice: '10' }
    }
  ])('rejects $description with HTTP 400', async ({ query }) => {
    const user = await createTestUser();

    const response = await searchEvents(user, query);

    expect(response.status).toBe(400);
  }, testTimeout);

  it('matches regex special characters literally', async () => {
    const user = await createTestUser();
    const matchingEvent = await createEventFixture('literal-match', {
      name: 'C++ (Beginner)',
      venue: 'Hall [A]'
    });

    const response = await searchEvents(user, {
      name: 'C++',
      venue: '[A]'
    });

    expect(response.status).toBe(200);
    expect(eventCodes(response)).toEqual([matchingEvent.eventCode]);
  }, testTimeout);

  it('returns complete public event details including imageUrl', async () => {
    const user = await createTestUser();
    const event = await createEventFixture('complete-details', {
      name: 'Complete Search Event',
      venue: 'Complete Venue',
      category: 'THEATRE',
      dateTime: dates.middle,
      ticketPrice: 45.75,
      seatsAvailable: 12,
      imageUrl: 'https://example.com/search-event.png'
    });

    const response = await searchEvents(user, { name: 'Complete Search' });

    expect(response.status).toBe(200);
    expect(response.body.events).toContainEqual({
      id: event._id.toString(),
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: event.dateTime.toISOString(),
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable,
      imageUrl: event.imageUrl
    });
  }, testTimeout);
});
