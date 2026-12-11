import { getTestDatabase } from './testDb.js';

const dayInMilliseconds = 24 * 60 * 60 * 1000;
const uuidPattern = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

const eventCodePattern = new RegExp(
  `^(?:EVT|LIST|MANAGE|SEARCH|SEATS)-${uuidPattern}-.+$`,
  'i'
);
const userEmailPattern = new RegExp(
  `^event-(?:create|list|manage|search|seats)-${uuidPattern}-${uuidPattern}@example\\.com$`,
  'i'
);

export const createRelativeEventDates = () => {
  const now = Date.now();

  return {
    past: new Date(now - 365 * dayInMilliseconds),
    early: new Date(now + 30 * dayInMilliseconds),
    middle: new Date(now + 60 * dayInMilliseconds),
    late: new Date(now + 90 * dayInMilliseconds),
    later: new Date(now + 120 * dayInMilliseconds)
  };
};

export const cleanupStaleEventFixtures = async () => {
  const database = getTestDatabase();

  await database.collection('events').deleteMany({
    eventCode: { $regex: eventCodePattern }
  });
  await database.collection('users').deleteMany({
    email: { $regex: userEmailPattern }
  });
};

export const cleanupOwnedEventFixtures = async ({
  testRunId,
  eventIds = new Set(),
  eventCodes = new Set()
}) => {
  if (!testRunId) {
    throw new Error('A test run ID is required for fixture cleanup.');
  }

  const database = getTestDatabase();
  const eventFilters = [];

  if (eventIds.size > 0) {
    eventFilters.push({ _id: { $in: [...eventIds] } });
  }

  if (eventCodes.size > 0) {
    eventFilters.push({ eventCode: { $in: [...eventCodes] } });
  }

  if (eventFilters.length > 0) {
    await database.collection('events').deleteMany({ $or: eventFilters });
  }

  await database.collection('users').deleteMany({ testRunId });

  eventIds.clear();
  eventCodes.clear();
};
