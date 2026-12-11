import { randomUUID } from 'node:crypto';

import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase,
  TEST_DATABASE_NAME
} from '../helpers/testDb.js';

const testTimeout = 30_000;
const collectionName = 'integration_test_documents';
const testRunId = `database-test-${randomUUID()}`;
const persistedDocumentId = `${testRunId}-persisted`;
const rolledBackDocumentId = `${testRunId}-rolled-back`;

let collection;

describe('MongoDB integration', () => {
  beforeAll(async () => {
    await connectTestDB();
    collection = getTestDatabase().collection(collectionName);
  }, testTimeout);

  afterAll(async () => {
    try {
      if (mongoose.connection.readyState === 1) {
        const database = getTestDatabase();
        await database.collection(collectionName).deleteMany({ testRunId });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('connects to the dedicated test database', () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).toBe(TEST_DATABASE_NAME);
  }, testTimeout);

  it('persists a uniquely identified temporary document', async () => {
    await collection.insertOne({
      _id: persistedDocumentId,
      testRunId,
      type: 'persisted'
    });

    const persistedDocument = await collection.findOne({
      _id: persistedDocumentId,
      testRunId
    });

    expect(persistedDocument).toMatchObject({
      _id: persistedDocumentId,
      testRunId,
      type: 'persisted'
    });
  }, testTimeout);

  it('rolls back a transaction without persisting its temporary document', async () => {
    const session = await mongoose.startSession();

    try {
      await expect(
        session.withTransaction(async () => {
          await collection.insertOne(
            {
              _id: rolledBackDocumentId,
              testRunId,
              type: 'rolled-back'
            },
            { session }
          );

          throw new Error('Intentional transaction rollback.');
        })
      ).rejects.toThrow('Intentional transaction rollback.');
    } finally {
      await session.endSession();
    }

    const rolledBackDocument = await collection.findOne({
      _id: rolledBackDocumentId,
      testRunId
    });

    expect(rolledBackDocument).toBeNull();
  }, testTimeout);
});
