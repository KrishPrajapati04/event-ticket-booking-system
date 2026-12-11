import 'dotenv/config';

import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initializeUserIndexes } from './modules/auth/user.model.js';
import { validateJwtConfig } from './modules/auth/auth.service.js';
import { initializeEventIndexes } from './modules/events/event.model.js';
import { initializeBookingIndexes } from './modules/bookings/booking.model.js';

const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || 'event_ticket_booking';

let server;
let isShuttingDown = false;

const startServer = async () => {
  try {
    validateJwtConfig();
    await connectDB(mongoUri, dbName);
    await initializeUserIndexes();
    await initializeEventIndexes();
    await initializeBookingIndexes();

    server = app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch {
    console.error('Server startup failed.');
    await disconnectDB();
    process.exitCode = 1;
  }
};

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }

    await disconnectDB();
    console.log(`${signal} received. Server shut down.`);
  } catch {
    console.error('Graceful shutdown failed.');
    process.exitCode = 1;
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await startServer();
