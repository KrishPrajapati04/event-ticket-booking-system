import { useEffect, useState } from 'react';

import { clearSession, readSession, saveSession, subscribeToSession } from '../../../lib/auth/session.js';
import { login as requestLogin } from '../auth.service.js';
import { AuthContext } from './AuthContext.js';

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  useEffect(() => subscribeToSession(() => setSession(readSession())), []);

  async function login(credentials) {
    const result = await requestLogin(credentials);
    saveSession(result);
  }

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      login,
      logout: clearSession
    }}>
      {children}
    </AuthContext.Provider>
  );
}
