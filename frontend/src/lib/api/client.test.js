import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { login } from '../../features/auth/auth.service.js';
import { readSession, saveSession } from '../auth/session.js';
import { apiRequest } from './client.js';

const session = {
  token: 'test-only-current-token',
  user: { id: '507f1f77bcf86cd799439011', name: 'Alex', email: 'alex@example.com', role: 'USER' }
};

const unauthorized = () => new Response(JSON.stringify({ message: 'Authentication required.' }), {
  status: 401,
  headers: { 'Content-Type': 'application/json' }
});

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('API session invalidation', () => {
  it('does not attach a token or expire the existing session for a failed login attempt', async () => {
    saveSession(session);
    const fetchMock = vi.fn().mockResolvedValue(unauthorized());
    vi.stubGlobal('fetch', fetchMock);

    await expect(login({ email: 'alex@example.com', password: 'wrong-test-password' })).rejects.toMatchObject({ status: 401 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new Headers(fetchMock.mock.calls[0][1].headers).has('Authorization')).toBe(false);
    expect(readSession()).toEqual(session);
  });

  it('does not clear a newer session when an old authenticated request returns 401', async () => {
    saveSession(session);
    let resolveRequest;
    vi.stubGlobal('fetch', vi.fn(() => new Promise(resolve => { resolveRequest = resolve; })));
    const request = apiRequest('/bookings/me');
    const newerSession = { ...session, token: 'test-only-newer-token' };
    saveSession(newerSession);
    resolveRequest(unauthorized());

    await expect(request).rejects.toMatchObject({ status: 401 });
    expect(readSession()).toEqual(newerSession);
  });
});
