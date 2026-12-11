import { randomUUID } from 'node:crypto';

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase
} from '../helpers/testDb.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const testJwtSecret = `auth-integration-test-${randomUUID()}`;
const validPassword = 'ValidPassword123!';
const usersCollectionName = 'users';
const createdEmails = new Set();

process.env.JWT_SECRET = testJwtSecret;

const { default: app } = await import('../../src/app.js');

let testConnection;
let users;

const trackEmail = (email) => {
  createdEmails.add(email);
  createdEmails.add(email.toLowerCase());
  return email;
};

const newEmail = (label) => trackEmail(`auth-${testRunId}-${label}@example.com`);

const registerUser = async ({
  email = newEmail(`user-${randomUUID()}`),
  name = 'Test User',
  password = validPassword,
  role
} = {}) => {
  const payload = { name, email, password };

  trackEmail(email);

  if (role !== undefined) {
    payload.role = role;
  }

  return request(app).post('/api/auth/register').send(payload);
};

const expectPublicUser = (user, expectedUser) => {
  expect(user).toEqual({
    id: expect.any(String),
    name: expectedUser.name,
    email: expectedUser.email,
    role: expectedUser.role
  });
  expect(user).not.toHaveProperty('password');
  expect(user).not.toHaveProperty('passwordHash');
};

describe('authentication API', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection(usersCollectionName);
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1 && createdEmails.size > 0) {
        const database = getTestDatabase();
        await database.collection(usersCollectionName).deleteMany({
          email: { $in: [...createdEmails] }
        });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  describe('POST /api/auth/register', () => {
    it('registers a USER and persists a bcrypt-verifiable password hash', async () => {
      const email = newEmail('registration');
      const password = 'RegistrationPassword123!';
      const response = await registerUser({
        email,
        name: 'Registration User',
        password
      });

      expect(response.status).toBe(201);
      expectPublicUser(response.body.user, {
        id: response.body.user.id,
        name: 'Registration User',
        email,
        role: 'USER'
      });

      const storedUser = await users.findOne({ email });
      const storedPasswordHash = storedUser?.passwordHash ?? storedUser?.password;

      expect(storedUser).not.toBeNull();
      expect(storedPasswordHash).toEqual(expect.any(String));
      expect(storedPasswordHash).not.toBe(password);
      expect(await bcrypt.compare(password, storedPasswordHash)).toBe(true);
    }, testTimeout);

    it('rejects duplicate email addresses with HTTP 409', async () => {
      const email = newEmail('duplicate');

      expect((await registerUser({ email })).status).toBe(201);

      const duplicateResponse = await registerUser({ email });

      expect(duplicateResponse.status).toBe(409);
    }, testTimeout);

    it('rejects case-insensitive duplicate email addresses with HTTP 409', async () => {
      const email = newEmail('case-insensitive');

      expect((await registerUser({ email })).status).toBe(201);

      const duplicateResponse = await registerUser({ email: email.toUpperCase() });

      expect(duplicateResponse.status).toBe(409);
    }, testTimeout);

    it.each([
      {
        description: 'an invalid email',
        payload: {
          name: 'Invalid Email User',
          email: trackEmail(`not-an-email-${testRunId}`),
          password: validPassword
        }
      },
      {
        description: 'missing name',
        payload: {
          email: newEmail('missing-name'),
          password: validPassword
        }
      },
      {
        description: 'missing email',
        payload: {
          name: 'Missing Email User',
          password: validPassword
        }
      },
      {
        description: 'missing password',
        payload: {
          name: 'Missing Password User',
          email: newEmail('missing-password')
        }
      },
      {
        description: 'a password shorter than eight characters',
        payload: {
          name: 'Short Password User',
          email: newEmail('short-password'),
          password: 'short'
        }
      }
    ])('rejects $description with HTTP 400', async ({ payload }) => {
      const response = await request(app).post('/api/auth/register').send(payload);

      expect(response.status).toBe(400);
    }, testTimeout);

    it('rejects an attempted ADMIN registration with HTTP 400', async () => {
      const response = await registerUser({
        email: newEmail('admin-attempt'),
        name: 'Admin Attempt',
        role: 'ADMIN'
      });

      expect(response.status).toBe(400);
    }, testTimeout);
  });

  describe('POST /api/auth/login', () => {
    it('returns a signed JWT containing the user ID and role', async () => {
      const email = newEmail('login-success');
      const name = 'Login User';
      const registrationResponse = await registerUser({ email, name });
      expect(registrationResponse.status).toBe(201);

      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({ email, password: validPassword });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.token).toEqual(expect.any(String));
      expectPublicUser(loginResponse.body.user, {
        id: loginResponse.body.user.id,
        name,
        email,
        role: 'USER'
      });

      const tokenPayload = jwt.verify(loginResponse.body.token, testJwtSecret);

      expect(tokenPayload.role).toBe('USER');
      expect([tokenPayload.userId, tokenPayload.id, tokenPayload.sub]).toContain(
        loginResponse.body.user.id
      );
    }, testTimeout);

    it('uses the same generic error for an incorrect password and unknown email', async () => {
      const email = newEmail('login-errors');
      const registrationResponse = await registerUser({ email });
      expect(registrationResponse.status).toBe(201);

      const incorrectPasswordResponse = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'WrongPassword123!' });
      const unknownEmailResponse = await request(app)
        .post('/api/auth/login')
        .send({ email: newEmail('unknown-login'), password: validPassword });

      expect(incorrectPasswordResponse.status).toBe(401);
      expect(unknownEmailResponse.status).toBe(401);
      expect(incorrectPasswordResponse.body.message).toEqual(expect.any(String));
      expect(unknownEmailResponse.body.message).toBe(
        incorrectPasswordResponse.body.message
      );
    }, testTimeout);

    it.each([
      { description: 'missing email', payload: { password: validPassword } },
      { description: 'missing password', payload: { email: newEmail('missing-login-password') } },
      { description: 'missing credentials', payload: {} }
    ])('rejects $description with HTTP 400', async ({ payload }) => {
      const response = await request(app).post('/api/auth/login').send(payload);

      expect(response.status).toBe(400);
    }, testTimeout);
  });
});
