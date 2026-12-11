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
const testJwtSecret = `event-search-integration-test-${randomUUID()}`;
const createdEventIds = new Set();
const createdEventCodes = new Set();
const ownedEventCodePattern = new RegExp(`^SEARCH-${testRunId}-.+$`, 'i');
const ownedUserEmailPattern = new RegExp(
  `^event-search-${testRunId}-[0-9a-f-]{36}@example\\.com$`,
  'i'
);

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
    dateTime: new Date(dates.early),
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

const cleanupOwnedFixtures = async () => {
  const database = getTestDatabase();

  await database.collection('events').deleteMany({
    $or: [
      { _id: { $in: [...createdEventIds] } },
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

  createdEventIds.clear();
  createdEventCodes.clear();
};

const eventCodes = (response) =>
  response.body.events.map((event) => event.eventCode);

describe('GET /api/events/search', () => {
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
      dateTime: new Date(dates.early)
    });
    const middleEvent = await createEventFixture('date-middle', {
      dateTime: new Date(dates.middle)
    });
    const lateEvent = await createEventFixture('date-late', {
      dateTime: new Date(dates.late)
    });

    const startOnlyResponse = await searchEvents(user, {
      startDate: dates.middle
    });
    const endOnlyResponse = await searchEvents(user, {
      endDate: dates.middle
    });
    const boundedResponse = await searchEvents(user, {
      startDate: dates.middle,
      endDate: dates.late
    });

    expect(eventCodes(startOnlyResponse)).toEqual([
      middleEvent.eventCode,
      lateEvent.eventCode
    ]);
    expect(eventCodes(endOnlyResponse)).toEqual([
      earlyEvent.eventCode,
      middleEvent.eventCode
    ]);
    expect(eventCodes(boundedResponse)).toEqual([
      middleEvent.eventCode,
      lateEvent.eventCode
    ]);
  }, testTimeout);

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
      dateTime: new Date(dates.middle),
      ticketPrice: 40
    });
    const nameOnlyEvent = await createEventFixture('combined-name-only', {
      name: 'Jazz Under Stars',
      venue: 'Different Venue',
      category: 'MUSIC',
      dateTime: new Date(dates.middle),
      ticketPrice: 40
    });

    const response = await searchEvents(user, {
      name: 'jazz',
      venue: 'hall',
      category: 'music',
      startDate: dates.early,
      endDate: dates.late,
      minPrice: '40',
      maxPrice: '40'
    });

    expect(eventCodes(response)).toEqual([matchingEvent.eventCode]);
    expect(eventCodes(response)).not.toContain(nameOnlyEvent.eventCode);
  }, testTimeout);

  it('returns all upcoming events when filters are empty', async () => {
    const user = await createTestUser();
    const pastEvent = await createEventFixture('empty-past', {
      dateTime: new Date(dates.past)
    });
    const earlyEvent = await createEventFixture('empty-early', {
      dateTime: new Date(dates.early)
    });
    const lateEvent = await createEventFixture('empty-late', {
      dateTime: new Date(dates.late)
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
      dateTime: new Date(dates.past),
      seatsAvailable: 50
    });
    const soldOutEvent = await createEventFixture('visibility-sold-out', {
      dateTime: new Date(dates.middle),
      seatsAvailable: 0
    });

    const response = await searchEvents(user);

    expect(eventCodes(response)).toContain(soldOutEvent.eventCode);
    expect(eventCodes(response)).not.toContain(pastEvent.eventCode);
  }, testTimeout);

  it('sorts matching events by dateTime ascending', async () => {
    const user = await createTestUser();
    const lateEvent = await createEventFixture('sort-late', {
      dateTime: new Date(dates.late)
    });
    const earlyEvent = await createEventFixture('sort-early', {
      dateTime: new Date(dates.early)
    });
    const middleEvent = await createEventFixture('sort-middle', {
      dateTime: new Date(dates.middle)
    });

    const response = await searchEvents(user);

    expect(eventCodes(response)).toEqual([
      earlyEvent.eventCode,
      middleEvent.eventCode,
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
      query: { startDate: dates.late, endDate: dates.early }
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
      dateTime: new Date(dates.middle),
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
