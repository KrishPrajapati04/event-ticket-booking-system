import { apiRequest } from '../../lib/api/client.js';
import { readEventFilters, toApiFilters } from './eventFilters.js';

let inventoryVersion = Date.now();

export function getEventInventoryVersion() {
  return inventoryVersion;
}

export function invalidateEventInventory() {
  inventoryVersion += 1;
}

export async function getUpcomingEvents({ signal, filters = {} } = {}) {
  const params = new URLSearchParams(toApiFilters(readEventFilters(new URLSearchParams(filters))));
  const path = params.size ? `/events/search?${params}` : '/events';
  const result = await apiRequest(path, { signal, cache: 'no-store' });
  if (!Array.isArray(result?.events)) {
    throw new Error('The server returned an unexpected events response.');
  }
  return result.events;
}

export async function getEventById(eventId, { signal } = {}) {
  const result = await apiRequest(`/events/${encodeURIComponent(eventId)}`, { signal, cache: 'no-store' });
  if (!result?.event || result.event.id !== eventId) {
    throw new Error('The server returned an unexpected event response.');
  }
  return result.event;
}

export async function saveEvent(eventId, fields) {
  const result = await apiRequest(eventId ? `/events/${encodeURIComponent(eventId)}` : '/events', {
    method: eventId ? 'PUT' : 'POST', body: fields
  });
  if (!result?.event?.id) {
    const error = new Error('Unable to verify the result. Check Manage Events before trying again.');
    error.uncertain = true;
    throw error;
  }
  invalidateEventInventory();
  return result.event;
}

export async function deleteEvent(eventId) {
  await apiRequest(`/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' });
  invalidateEventInventory();
}

export async function addEventSeats(eventId, seats) {
  const result = await apiRequest(`/events/${encodeURIComponent(eventId)}/add-seats`, {
    method: 'POST', body: { seats }
  });
  if (result?.event?.id !== eventId || !Number.isSafeInteger(result.event.seatsAvailable) || result.event.seatsAvailable < 0) {
    const error = new Error('The result could not be verified.');
    error.uncertain = true;
    throw error;
  }
  invalidateEventInventory();
  return result.event;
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
