import { randomUUID } from 'node:crypto';

import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import User from '../../src/modules/auth/user.model.js';
import { provisionAdmin } from '../../src/modules/admin/admin.service.js';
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

  it('is idempotent when provisioning an existing ADMIN', async () => {
    const email = newEmail('existing-admin');
    const input = {
      name: 'Existing Admin',
      email: email.toUpperCase(),
      password: 'ExistingAdminPassword123!'
    };

    await createExistingUser({ email, role: 'ADMIN', password: input.password });

    await provisionAdmin(input);
    await provisionAdmin(input);

    const matchingUsers = await users.find({ email: email.toLowerCase() }).toArray();

    expect(matchingUsers).toHaveLength(1);
    expect(matchingUsers[0].role).toBe('ADMIN');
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
