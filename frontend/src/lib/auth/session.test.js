import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { clearSession, readSession, saveSession } from './session.js';

const session = {
  token: 'test-only-token',
  user: { id: '507f1f77bcf86cd799439011', name: 'Alex', email: 'alex@example.com', role: 'USER' }
};

beforeEach(() => sessionStorage.clear());
afterEach(() => sessionStorage.clear());

describe('Session persistence safety', () => {
  it('persists only the token and public user fields', () => {
    saveSession({ ...session, password: 'never-store-this', user: { ...session.user, passwordHash: 'never-store-this' } });

    expect(readSession()).toEqual(session);
    expect(sessionStorage.getItem('eventra.session')).not.toContain('never-store-this');
  });

  it.each(['invalid JSON', 'null', JSON.stringify({ token: 'test-only-token', user: {} })])(
    'discards malformed stored session %s without crashing', stored => {
      sessionStorage.setItem('eventra.session', stored);

      expect(readSession()).toBeNull();
      expect(sessionStorage.getItem('eventra.session')).toBeNull();
    }
  );

  it('clears the session without removing unrelated browser preferences', () => {
    sessionStorage.setItem('eventra.preference', 'test-only-preference');
    saveSession(session);

    clearSession();

    expect(readSession()).toBeNull();
    expect(sessionStorage.getItem('eventra.preference')).toBe('test-only-preference');
  });
});
