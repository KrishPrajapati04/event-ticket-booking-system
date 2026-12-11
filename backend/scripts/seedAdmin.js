import 'dotenv/config';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { connectDB, disconnectDB } from '../src/config/db.js';
import { initializeUserIndexes } from '../src/modules/auth/user.model.js';
import { provisionAdmin } from '../src/modules/admin/admin.service.js';

const getAdminCredentials = () => {
  const credentials = {
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD
  };

  if (Object.values(credentials).some((value) => !value)) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required.');
  }

  return credentials;
};

export const seedAdmin = async () => {
  const credentials = getAdminCredentials();

  await connectDB(
    process.env.MONGODB_URI,
    process.env.MONGODB_DB_NAME || 'event_ticket_booking'
  );
  await initializeUserIndexes();

  return provisionAdmin(credentials);
};

const run = async () => {
  try {
    await seedAdmin();
    console.log('Admin provisioning completed.');
  } catch {
    console.error('Admin provisioning failed.');
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  await run();
}
