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

export async function bookEvent(eventId, tickets) {
  const result = await apiRequest(`/events/${encodeURIComponent(eventId)}/book`, {
    method: 'POST',
    body: { tickets }
  });
  const booking = result?.booking;
  if (booking?.status !== 'CONFIRMED' || !booking.id || booking.eventId !== eventId ||
      booking.tickets !== tickets || !Number.isFinite(booking.totalPrice) || booking.totalPrice < 0) {
    throw new Error('Unable to verify the booking. Check My Bookings before trying again.');
  }
  return booking;
}
