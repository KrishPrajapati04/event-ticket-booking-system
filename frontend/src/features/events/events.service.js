import { apiRequest } from '../../lib/api/client.js';

export async function getUpcomingEvents({ signal } = {}) {
  const result = await apiRequest('/events', { signal });
  if (!Array.isArray(result?.events)) {
    throw new Error('The server returned an unexpected events response.');
  }
  return result.events;
}
