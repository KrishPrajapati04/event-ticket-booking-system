import { randomUUID } from 'node:crypto';

import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import User from '../../src/modules/auth/user.model.js';
import { provisionAdmin } from '../../src/modules/admin/admin.service.js';
import { acceptedPasswordCases, oversizedPasswordCases } from '../helpers/passwordFixtures.js';
import {
  connectTestDB,
  disconnectTestDB,
  getTestDatabase
} from '../helpers/testDb.js';

const testTimeout = 30_000;
const testRunId = randomUUID();
const usersCollectionName = 'users';
const createdEmails = new Set();

let testConnection;
let users;

const trackEmail = (email) => {
  createdEmails.add(email);
  createdEmails.add(email.toLowerCase());
  return email;
};

const newEmail = (label) =>
  trackEmail(`admin-provisioning-${testRunId}-${label}@example.com`);

const createExistingUser = async ({ email, role, password = 'ExistingPassword123!' }) => {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: `${role} Existing User`,
    email: email.toLowerCase(),
    passwordHash,
    role
  });

  return { user, passwordHash };
};

describe('admin account provisioning', () => {
  beforeAll(async () => {
    testConnection = await connectTestDB();
    users = getTestDatabase().collection(usersCollectionName);
    await User.init();
  }, testTimeout);

  afterAll(async () => {
    try {
      if (testConnection?.readyState === 1) {
        const database = getTestDatabase();
        await database.collection(usersCollectionName).deleteMany({
          $or: [
            { testRunId },
            { email: { $in: [...createdEmails] } }
          ]
        });
      }
    } finally {
      await disconnectTestDB();
    }
  }, testTimeout);

  it('creates an ADMIN with a normalized email and bcrypt password hash', async () => {
    const email = newEmail('success');
    const password = 'AdminPassword123!';
    const normalizedEmail = email.toLowerCase();

    await provisionAdmin({
      name: 'Provisioned Admin',
      email: email.toUpperCase(),
      password
    });

    const storedUser = await users.findOne({ email: normalizedEmail });

    expect(storedUser).not.toBeNull();
    expect(storedUser.name).toBe('Provisioned Admin');
    expect(storedUser.email).toBe(normalizedEmail);
    expect(storedUser.role).toBe('ADMIN');
    expect(storedUser.passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, storedUser.passwordHash)).toBe(true);
  }, testTimeout);

  it('creates one ADMIN when provisioning requests race for the same normalized email', async () => {
    const email = newEmail('concurrent-admin');
    const passwords = ['FirstAdminPassword123!', 'SecondAdminPassword123!'];
    const attempts = await Promise.allSettled([
      provisionAdmin({ name: 'First Admin', email, password: passwords[0] }),
      provisionAdmin({ name: 'Second Admin', email: ` ${email.toUpperCase()} `, password: passwords[1] })
    ]);

    expect(attempts.map(attempt => attempt.status)).toEqual(['fulfilled', 'fulfilled']);
    const results = attempts.map(attempt => attempt.value);
    const accounts = await users.find({ email }).toArray();
    expect(accounts).toHaveLength(1);
    const stored = accounts[0];
    expect(stored.role).toBe('ADMIN');
    for (const result of results) {
      expect(result).toEqual({
        id: stored._id.toString(), name: stored.name, email, role: 'ADMIN'
      });
    }
    const winner = stored.name === 'First Admin' ? 0 : 1;
    expect(stored.passwordHash).not.toBe(passwords[winner]);
    expect(await bcrypt.compare(passwords[winner], stored.passwordHash)).toBe(true);
    expect(await bcrypt.compare(passwords[1 - winner], stored.passwordHash)).toBe(false);
  }, testTimeout);

  it.each(acceptedPasswordCases)('accepts a %s admin password of exactly 72 UTF-8 bytes', async (_, password) => {
    const email = newEmail(`password-limit-${randomUUID()}`);
    expect(Buffer.byteLength(password, 'utf8')).toBe(72);

    const result = await provisionAdmin({ name: 'Password Limit Admin', email, password });

    const stored = await users.findOne({ email });
    expect(result.id).toBe(stored._id.toString());
    expect(stored.role).toBe('ADMIN');
    expect(stored.passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, stored.passwordHash)).toBe(true);
  }, testTimeout);

  it.each(oversizedPasswordCases)('rejects a %s admin password exceeding 72 UTF-8 bytes', async (_, password) => {
    const email = newEmail(`password-too-long-${randomUUID()}`);
    expect(Buffer.byteLength(password, 'utf8')).toBeGreaterThan(72);

    await expect(provisionAdmin({ name: 'Invalid Password Admin', email, password }))
      .rejects.toMatchObject({ statusCode: 400 });
    expect(await users.countDocuments({ email })).toBe(0);
  }, testTimeout);

  it.each([
    {
      description: 'an invalid email',
      input: {
        name: 'Invalid Email Admin',
        email: trackEmail(`invalid-email-${testRunId}`),
        password: 'AdminPassword123!'
      }
    },
    {
      description: 'a missing name',
      input: {
        email: newEmail('missing-name'),
        password: 'AdminPassword123!'
      }
    },
    {
      description: 'a short password',
      input: {
        name: 'Short Password Admin',
        email: newEmail('short-password'),
        password: 'short'
      }
    }
  ])('rejects provisioning with $description', async ({ input }) => {
    await expect(provisionAdmin(input)).rejects.toMatchObject({
      statusCode: 400
    });
  }, testTimeout);

  it('preserves the original hash when repeatedly provisioning an ADMIN with a different password', async () => {
    const email = newEmail('existing-admin');
    const originalPassword = 'OriginalAdminPassword123!';
    const input = {
      name: 'Existing Admin',
      email: email.toUpperCase(),
      password: 'ReplacementAdminPassword123!'
    };

    const { user, passwordHash } = await createExistingUser({ email, role: 'ADMIN', password: originalPassword });

    await provisionAdmin(input);
    await provisionAdmin(input);

    const matchingUsers = await users.find({ email: email.toLowerCase() }).toArray();

    expect(matchingUsers).toHaveLength(1);
    expect(matchingUsers[0].role).toBe('ADMIN');
    expect(matchingUsers[0]._id).toEqual(user._id);
    expect(matchingUsers[0].passwordHash).toBe(passwordHash);
    expect(await bcrypt.compare(originalPassword, matchingUsers[0].passwordHash)).toBe(true);
    expect(await bcrypt.compare(input.password, matchingUsers[0].passwordHash)).toBe(false);
  }, testTimeout);

  it('rejects an existing USER email without changing its role', async () => {
    const email = newEmail('existing-user');
    const { user, passwordHash } = await createExistingUser({
      email,
      role: 'USER'
    });

    await expect(
      provisionAdmin({
        name: 'Attempted Admin',
        email: email.toUpperCase(),
        password: 'AdminPassword123!'
      })
    ).rejects.toMatchObject({ statusCode: 409 });

    const storedUser = await users.findOne({ _id: user._id });

    expect(storedUser.role).toBe('USER');
    expect(storedUser.passwordHash).toBe(passwordHash);
  }, testTimeout);
});
