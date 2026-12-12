import { apiRequest } from '../../lib/api/client.js';

export async function getMyBookings(signal) {
  const result = await apiRequest('/bookings/me', { signal, cache: 'no-store' });
  if (!Array.isArray(result?.bookings)) {
    throw new Error('Could not read booking history.');
  }
  return result.bookings;
}

export async function cancelBooking(id) {
  const result = await apiRequest(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
  if (result?.booking?.id !== id || result.booking.status !== 'CANCELLED') {
    throw new Error('Could not verify the cancellation.');
  }
  return result.booking;
}
