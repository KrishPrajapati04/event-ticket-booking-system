import { API_BASE_URL } from '../../config/env.js';
import { clearSession, readSession } from '../auth/session.js';

export async function apiRequest(path, { auth = true, body, headers, timeout = 15_000, ...options } = {}) {
  const session = auth ? readSession() : null;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');
  if (session) requestHeaders.set('Authorization', `Bearer ${session.token}`);

  let response;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), timeout);
  const signal = options.signal
    ? AbortSignal.any([options.signal, controller.signal])
    : controller.signal;
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`, {
      ...options,
      signal,
      headers: requestHeaders,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
  } catch (error) {
    const failure = new Error(error.name === 'TimeoutError'
      ? 'The request timed out. Its result may still complete. Check My Bookings before trying again.'
      : 'Unable to connect. The request result may be uncertain. Check My Bookings before trying again.');
    failure.uncertain = true;
    throw failure;
  } finally {
    clearTimeout(timeoutId);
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
