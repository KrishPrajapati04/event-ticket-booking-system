import { randomUUID } from 'node:crypto';

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { provisionAdmin } from '../../src/modules/admin/admin.service.js';
import { acceptedPasswordCases, oversizedPasswordCases } from '../helpers/passwordFixtures.js';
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

    it('creates exactly one USER when registrations race for the same normalized email', async () => {
      const email = newEmail('concurrent-registration');
      const passwords = ['FirstRegistration123!', 'SecondRegistration123!'];
      const responses = await Promise.all([
        registerUser({ email, password: passwords[0] }),
        registerUser({ email: ` ${email.toUpperCase()} `, password: passwords[1] })
      ]);

      expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
      const accounts = await users.find({ email }).toArray();
      expect(accounts).toHaveLength(1);
      expect(accounts[0].role).toBe('USER');
      const winner = responses.findIndex(response => response.status === 201);
      expect(responses[winner].body.user.id).toBe(accounts[0]._id.toString());
      expect(accounts[0].passwordHash).not.toBe(passwords[winner]);
      expect(await bcrypt.compare(passwords[winner], accounts[0].passwordHash)).toBe(true);
      expect(await bcrypt.compare(passwords[1 - winner], accounts[0].passwordHash)).toBe(false);
    }, testTimeout);

    it('keeps one account and the winning role and password when registration races with provisioning', async () => {
      const email = newEmail('registration-provisioning-race');
      const userPassword = 'UserRacePassword123!';
      const adminPassword = 'AdminRacePassword123!';
      const [registration, provisioning] = await Promise.allSettled([
        registerUser({ email, password: userPassword }),
        provisionAdmin({ name: 'Racing Admin', email: email.toUpperCase(), password: adminPassword })
      ]);

      expect(registration.status).toBe('fulfilled');
      const response = registration.value;
      expect([201, 409]).toContain(response.status);
      const accounts = await users.find({ email }).toArray();
      expect(accounts).toHaveLength(1);
      const stored = accounts[0];
      if (response.status === 201) {
        expect(provisioning.status).toBe('rejected');
        expect(provisioning.reason).toMatchObject({ statusCode: 409 });
        expect(stored.role).toBe('USER');
        expect(response.body.user.id).toBe(stored._id.toString());
      } else {
        expect(provisioning.status).toBe('fulfilled');
        expect(provisioning.value).toMatchObject({ id: stored._id.toString(), role: 'ADMIN' });
        expect(stored.role).toBe('ADMIN');
      }
      const winnerPassword = response.status === 201 ? userPassword : adminPassword;
      const loserPassword = response.status === 201 ? adminPassword : userPassword;
      expect(await bcrypt.compare(winnerPassword, stored.passwordHash)).toBe(true);
      expect(await bcrypt.compare(loserPassword, stored.passwordHash)).toBe(false);
    }, testTimeout);

    it('never promotes an existing USER during concurrent registration and provisioning', async () => {
      const email = newEmail('existing-user-race');
      expect((await registerUser({ email })).status).toBe(201);
      const before = await users.findOne({ email });
      const [registration, provisioning] = await Promise.allSettled([
        registerUser({ email: email.toUpperCase(), password: 'ReplacementUser123!' }),
        provisionAdmin({ name: 'Attempted Admin', email, password: 'ReplacementAdmin123!' })
      ]);

      expect(registration.status).toBe('fulfilled');
      expect(registration.value.status).toBe(409);
      expect(provisioning.status).toBe('rejected');
      expect(provisioning.reason).toMatchObject({ statusCode: 409 });
      expect(await users.countDocuments({ email })).toBe(1);
      expect(await users.findOne({ email })).toEqual(before);
      expect(before.role).toBe('USER');
      expect(await bcrypt.compare(validPassword, before.passwordHash)).toBe(true);
    }, testTimeout);

    it.each(acceptedPasswordCases)('accepts a %s password of exactly 72 UTF-8 bytes', async (_, password) => {
      const email = newEmail(`password-limit-${randomUUID()}`);
      expect(Buffer.byteLength(password, 'utf8')).toBe(72);

      const response = await registerUser({ email, password });

      expect(response.status).toBe(201);
      const stored = await users.findOne({ email });
      expect(stored.role).toBe('USER');
      expect(stored.passwordHash).not.toBe(password);
      expect(await bcrypt.compare(password, stored.passwordHash)).toBe(true);
      expect((await request(app).post('/api/auth/login').send({ email, password })).status).toBe(200);
    }, testTimeout);

    it.each(oversizedPasswordCases)('rejects a %s password exceeding 72 UTF-8 bytes', async (_, password) => {
      const email = newEmail(`password-too-long-${randomUUID()}`);
      expect(Buffer.byteLength(password, 'utf8')).toBeGreaterThan(72);

      expect((await registerUser({ email, password })).status).toBe(400);
      expect(await users.countDocuments({ email })).toBe(0);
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
