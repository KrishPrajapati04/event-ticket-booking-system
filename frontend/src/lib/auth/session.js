const storageKey = 'eventra.session';
const listeners = new Set();

function safeSession(value) {
  const user = value?.user;
  if (typeof value?.token !== 'string' || !value.token.trim() ||
      !user || typeof user.id !== 'string' || !user.id ||
      typeof user.name !== 'string' || typeof user.email !== 'string' ||
      !['USER', 'ADMIN'].includes(user.role)) {
    return null;
  }

  return {
    token: value.token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  };
}

export function readSession() {
  try {
    const stored = sessionStorage.getItem(storageKey);
    if (!stored) return null;
    const session = safeSession(JSON.parse(stored));
    if (!session) sessionStorage.removeItem(storageKey);
    return session;
  } catch {
    try { sessionStorage.removeItem(storageKey); } catch { /* Storage may be unavailable. */ }
    return null;
  }
}

export function saveSession(value) {
  const session = safeSession(value);
  if (!session) throw new Error('Unable to read the sign-in response. Please try again.');
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(session));
  } catch {
    throw new Error('Unable to save your session. Allow browser storage and try again.');
  }
  listeners.forEach(listener => listener());
  return session;
}

export function clearSession() {
  try { sessionStorage.removeItem(storageKey); } catch { /* Treat unavailable storage as signed out. */ }
  listeners.forEach(listener => listener());
}

export function subscribeToSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
