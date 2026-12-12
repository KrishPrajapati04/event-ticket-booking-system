import { randomUUID } from 'node:crypto';

import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase
} from '../helpers/testDb.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = `authorization-integration-test-${randomUUID()}`;
const usersCollectionName = 'users';

process.env.JWT_SECRET = testJwtSecret;
process.env.JWT_EXPIRES_IN = '1h';

const [{ authenticate }, { authorize }, { errorHandler }] = await Promise.all([
  import('../../src/middleware/authenticate.js'),
  import('../../src/middleware/authorize.js'),
  import('../../src/middleware/errorHandler.js')
]);

const testApp = express();
const protectedHandler = vi.fn((req, res) => res.status(200).json({ status: 'authorized' }));

testApp.get(
  '/protected/user',
  authenticate,
  authorize('USER', 'ADMIN'),
  protectedHandler
);

testApp.get(
  '/protected/admin',
  authenticate,
  authorize('ADMIN'),
  protectedHandler
);

testApp.use(errorHandler);

let testConnection;
let users;

const createTestUser = async (role = 'USER') => {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: `${role} Authorization User`,
    email: `authorization-${testRunId}-${randomUUID()}@example.com`,
    passwordHash: 'test-only-password-hash',
    role,
    testRunId,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await users.insertOne(user);
  return user;
};

const createToken = (userId, role, options = { expiresIn: '1h' }) =>
  jwt.sign({ userId: userId.toString(), role }, testJwtSecret, options);

const authorizationHeader = (token) => ({
  Authorization: `Bearer ${token}`
});

describe('JWT authentication and role authorization', () => {
  beforeEach(() => {
    protectedHandler.mockClear();
  });

  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection(usersCollectionName);
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        const database = getTestDatabase();
        await database.collection(usersCollectionName).deleteMany({ testRunId });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('allows a valid USER JWT to access a protected route', async () => {
    const user = await createTestUser('USER');
    const token = createToken(user._id, user.role);

    const response = await request(testApp)
      .get('/protected/user')
      .set(authorizationHeader(token));

    expect(response.status).toBe(200);
  }, testTimeout);

  it('rejects a request with no authorization header', async () => {
    const response = await request(testApp).get('/protected/user');

    expect(response.status).toBe(401);
    expect(protectedHandler).not.toHaveBeenCalled();
  }, testTimeout);

  it.each([
    {
      description: 'an invalid JWT',
      token: () => 'not-a-jwt'
    },
    {
      description: 'an expired JWT',
      token: async () => {
        const user = await createTestUser('USER');
        return createToken(user._id, user.role, { expiresIn: -1 });
      }
    },
    {
      description: 'a tampered JWT',
      token: async () => {
        const user = await createTestUser('USER');
        const token = createToken(user._id, user.role);
        return `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
      }
    }
  ])('rejects $description with HTTP 401', async ({ token }) => {
    const response = await request(testApp)
      .get('/protected/user')
      .set(authorizationHeader(await token()));

    expect(response.status).toBe(401);
    expect(protectedHandler).not.toHaveBeenCalled();
  }, testTimeout);

  it.each(['HS384', 'HS512'])('rejects a correctly signed %s token before executing the handler', async algorithm => {
    const user = await createTestUser();
    const token = createToken(user._id, user.role, { algorithm, expiresIn: '1h' });
    expect(jwt.verify(token, testJwtSecret, { algorithms: [algorithm] }).userId)
      .toBe(user._id.toString());

    const response = await request(testApp).get('/protected/user')
      .set(authorizationHeader(token));

    expect(response.status).toBe(401);
    expect(protectedHandler).not.toHaveBeenCalled();
  }, testTimeout);

  it.each([
    ['future nbf', user => ({ userId: user._id.toString(), nbf: Math.floor(Date.now() / 1000) + 3600 })],
    ['missing userId', () => ({ role: 'USER' })],
    ['string payload', () => 'test-only JWT payload'],
    ['malformed string userId', () => ({ userId: 'not-an-object-id' })],
    ['object userId', () => ({ userId: { invalid: true } })],
    ['array userId', user => ({ userId: [user._id.toString()] })]
  ])('rejects a signed token with %s before executing the handler', async (_, payloadFor) => {
    const user = await createTestUser();
    const token = jwt.sign(payloadFor(user), testJwtSecret, { algorithm: 'HS256' });

    const response = await request(testApp).get('/protected/user')
      .set(authorizationHeader(token));

    expect(response.status).toBe(401);
    expect(protectedHandler).not.toHaveBeenCalled();
  }, testTimeout);

  it.each([
    { description: 'a missing Bearer token', value: 'Bearer' },
    { description: 'a non-Bearer scheme', value: 'Basic credentials' },
    { description: 'a malformed authorization value', value: 'Bearer token extra' }
  ])('rejects $description with HTTP 401', async ({ value }) => {
    const response = await request(testApp)
      .get('/protected/user')
      .set('Authorization', value);

    expect(response.status).toBe(401);
    expect(protectedHandler).not.toHaveBeenCalled();
  }, testTimeout);

  it('rejects a valid JWT when its user has been deleted with HTTP 401', async () => {
    const user = await createTestUser('USER');
    const token = createToken(user._id, user.role);
    await users.deleteOne({ _id: user._id, testRunId });

    const response = await request(testApp)
      .get('/protected/user')
      .set(authorizationHeader(token));

    expect(response.status).toBe(401);
    expect(protectedHandler).not.toHaveBeenCalled();
  }, testTimeout);

  it('denies a regular USER access to an admin route with HTTP 403', async () => {
    const user = await createTestUser('USER');
    const token = createToken(user._id, user.role);

    const response = await request(testApp)
      .get('/protected/admin')
      .set(authorizationHeader(token));

    expect(response.status).toBe(403);
  }, testTimeout);

  it('allows an ADMIN to access an admin route', async () => {
    const user = await createTestUser('ADMIN');
    const token = createToken(user._id, user.role);

    const response = await request(testApp)
      .get('/protected/admin')
      .set(authorizationHeader(token));

    expect(response.status).toBe(200);
  }, testTimeout);

  it('uses the current database role when a JWT role claim is outdated', async () => {
    const user = await createTestUser('USER');
    const staleAdminToken = createToken(user._id, 'ADMIN');

    const response = await request(testApp)
      .get('/protected/admin')
      .set(authorizationHeader(staleAdminToken));

    expect(response.status).toBe(403);
  }, testTimeout);
});
