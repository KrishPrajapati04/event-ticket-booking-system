import { apiRequest } from '../../lib/api/client.js';
import { readEventFilters, toApiFilters } from './eventFilters.js';

export async function getUpcomingEvents({ signal, filters = {} } = {}) {
  const params = new URLSearchParams(toApiFilters(readEventFilters(new URLSearchParams(filters))));
  const path = params.size ? `/events/search?${params}` : '/events';
  const result = await apiRequest(path, { signal });
  if (!Array.isArray(result?.events)) {
    throw new Error('The server returned an unexpected events response.');
  }
  return result.events;
}
