import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

import { connectDB, disconnectDB } from '../src/config/db.js';
import Event from '../src/modules/events/event.model.js';
import { createEvent } from '../src/modules/events/event.service.js';
import { createEventSchema } from '../src/modules/events/event.validation.js';
import { buildDemoEvents } from './demoEvents.js';

const developmentDatabase = 'event_ticket_booking';
const defaultPosterBaseUrl = 'http://localhost:5173/images/demo/';

export function readDemoSeedConfig(env) {
  if (env.NODE_ENV !== 'development') {
    throw new Error('Demo event seeding requires NODE_ENV=development.');
  }

  if (env.MONGODB_DB_NAME !== developmentDatabase) {
    throw new Error(`Set MONGODB_DB_NAME explicitly to ${developmentDatabase}.`);
  }

  const uri = env.MONGODB_URI?.trim();
  const uriParts = uri?.match(/^mongodb(?:\+srv)?:\/\/[^/?#]+(?:\/([^?#]*))?(?:\?[^#]*)?$/);
  if (!uriParts) {
    throw new Error('Set MONGODB_URI to the connection URI for your development database.');
  }
  if (uriParts[1] && uriParts[1] !== developmentDatabase) {
    throw new Error(`The database in MONGODB_URI must be omitted or set to ${developmentDatabase}.`);
  }

  let posterBaseUrl;
  try {
    posterBaseUrl = new URL(env.DEMO_POSTER_BASE_URL?.trim() || defaultPosterBaseUrl);
  } catch {
    throw new Error('DEMO_POSTER_BASE_URL must be an absolute HTTP(S) directory URL.');
  }
  if (!['http:', 'https:'].includes(posterBaseUrl.protocol) ||
      posterBaseUrl.username || posterBaseUrl.password || posterBaseUrl.search || posterBaseUrl.hash) {
    throw new Error('DEMO_POSTER_BASE_URL must be an HTTP(S) directory URL without credentials, a query or a fragment.');
  }
  if (!posterBaseUrl.pathname.endsWith('/')) posterBaseUrl.pathname += '/';

  return { uri, database: developmentDatabase, posterBaseUrl };
}

async function seedMissingEvents(events) {
  const result = { created: 0, skipped: 0 };

  for (const event of events) {
    const filter = { eventCode: event.eventCode };
    if (await Event.exists(filter)) {
      result.skipped++;
      continue;
    }

    try {
      await createEvent(event);
      result.created++;
    } catch (error) {
      // A concurrent run can insert the code after the initial lookup.
      if (error.statusCode !== 409 || !(await Event.exists(filter))) throw error;
      result.skipped++;
    }
  }

  return result;
}

async function main() {
  dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

  let config;
  try {
    config = readDemoSeedConfig(process.env);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  try {
    const events = buildDemoEvents(new Date(), config.posterBaseUrl);
    for (const event of events) {
      if (!createEventSchema.safeParse(event).success) {
        console.error(`Invalid demo event fixture: ${event.eventCode}.`);
        process.exitCode = 1;
        return;
      }
    }

    const connection = await connectDB(config.uri, config.database);
    if (connection.db?.databaseName !== developmentDatabase) {
      console.error('Demo event seeding refused: connected database is not the designated development database.');
      process.exitCode = 1;
      return;
    }

    const { created, skipped } = await seedMissingEvents(events);
    console.log(`Demo events in ${developmentDatabase}: ${created} created, ${skipped} already present.`);
  } catch {
    console.error('Demo event seeding failed. Review the development database configuration and rerun to insert remaining events.');
    process.exitCode = 1;
  } finally {
    try {
      await disconnectDB();
    } catch {
      console.error('Could not close the demo database connection.');
      process.exitCode = 1;
    }
  }
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) await main();
