import { API_BASE_URL } from '../../config/env.js';
import { clearSession, readSession } from '../auth/session.js';

export async function apiRequest(path, { auth = true, body, headers, ...options } = {}) {
  const session = auth ? readSession() : null;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');
  if (session) requestHeaders.set('Authorization', `Bearer ${session.token}`);

  let response;
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`, {
      ...options,
      headers: requestHeaders,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to connect. Check your connection and try again.');
  }

  if (response.status === 401 && session && readSession()?.token === session.token) {
    clearSession();
  }

  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch {
      if (response.ok) throw new Error('Unable to read the server response. Please try again.');
    }
  }

  if (!response.ok) {
    const error = new Error(typeof data?.message === 'string' ? data.message : 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}
