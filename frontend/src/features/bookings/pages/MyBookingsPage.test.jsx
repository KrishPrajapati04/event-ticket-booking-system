import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../../app/App.jsx';
import { API_BASE_URL } from '../../../config/env.js';
import { saveSession } from '../../../lib/auth/session.js';

const now = new Date('2032-08-14T12:00:00.000Z');
const token = 'test-only-booking-history-token';
const userId = '507f1f77bcf86cd799439099';
const baseUrl = API_BASE_URL.replace(/\/+$/, '');
const historyUrl = `${baseUrl}/bookings/me`;
const event = {
  id: '507f1f77bcf86cd799439011',
  eventCode: 'MONSOON-BRASS',
  name: 'Monsoon Brass Live',
  venue: 'Foundry Hall, Bengaluru',
  category: 'MUSIC',
  dateTime: '2032-08-19T14:00:00.000Z',
  ticketPrice: 1500,
  seatsAvailable: 6,
  imageUrl: 'https://posters.example.test/monsoon-brass.jpg'
};
const confirmed = {
  id: '507f1f77bcf86cd799439021',
  userId, eventId: event.id, tickets: 2,
  ticketPriceAtBooking: 1299.5, totalPrice: 2599,
  status: 'CONFIRMED', bookedAt: '2032-08-10T10:00:00.000Z', cancelledAt: null,
  event
};
const past = {
  ...confirmed,
  id: '507f1f77bcf86cd799439022', tickets: 1,
  ticketPriceAtBooking: 650, totalPrice: 650,
  eventId: '507f1f77bcf86cd799439012',
  event: { ...event, id: '507f1f77bcf86cd799439012', name: 'Courtyard Shorts', dateTime: '2032-08-10T14:00:00.000Z' }
};
const cancelled = {
  ...confirmed,
  id: '507f1f77bcf86cd799439023', status: 'CANCELLED',
  cancelledAt: '2032-08-12T10:00:00.000Z',
  eventId: '507f1f77bcf86cd799439013',
  event: { ...event, id: '507f1f77bcf86cd799439013', name: 'The Last Local' }
};
const newlyCancelled = { ...confirmed, status: 'CANCELLED', cancelledAt: now.toISOString() };
let fetchMock;

function requestAt(index) {
  return new Request(...fetchMock.mock.calls.at(index));
}

function historyReply(bookings = [confirmed, past, cancelled]) {
  return Response.json({ bookings });
}

function cancellationReply() {
  const booking = { ...newlyCancelled };
  delete booking.event;
  return Response.json({ booking });
}

function renderHistory() {
  render(<MemoryRouter initialEntries={['/bookings']}><App /></MemoryRouter>);
}

function BrowserBack() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate(-1)}>Browser Back</button>;
}

function main() {
  return within(screen.getByRole('main'));
}

function bookingCard(name) {
  const heading = main().getByRole('heading', { name });
  const card = heading.closest('article');
  expect(card).toBeVisible();
  return within(card);
}

async function loaded() {
  await main().findByRole('heading', { name: event.name });
}

it('copies the booking reference and identifies past confirmed events', async () => {
  const writeText = vi.fn().mockResolvedValue();
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
  fetchMock.mockResolvedValue(historyReply());
  renderHistory();
  await loaded();
  expect(bookingCard(past.event.name).getByText('Past event')).toBeVisible();
  expect(bookingCard(past.event.name).getByText('Confirmed')).toBeVisible();
  expect(bookingCard(event.name).queryByText('Past event')).not.toBeInTheDocument();
  fireEvent.click(bookingCard(event.name).getByRole('button', { name: 'Copy booking reference' }));
  await waitFor(() => expect(bookingCard(event.name).getByText('Copied')).toBeVisible());
  expect(writeText).toHaveBeenCalledWith(confirmed.id);
});

function chooseTab(name) {
  fireEvent.click(main().getByRole('tab', { name }));
}

function cancelRequest() {
  return fetchMock.mock.calls.map(([input, options]) => new Request(input, options))
    .filter(request => request.method === 'POST' && request.url === `${baseUrl}/bookings/${confirmed.id}/cancel`);
}

function openConfirmation() {
  fireEvent.click(bookingCard(event.name).getByRole('button', { name: /cancel booking/i }));
  return within(screen.getByRole('dialog', { name: /cancel booking/i }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  sessionStorage.clear();
  saveSession({ token, user: { id: userId, name: 'Alex Morgan', email: 'alex@example.test', role: 'USER' } });
  fetchMock = vi.fn().mockRejectedValue(new Error('Unexpected booking request'));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('My Bookings history and cancellation', () => {
  it('loads only the authenticated account’s booking history through the protected API', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    await loaded();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestAt(0).url).toBe(historyUrl);
    expect(requestAt(0).method).toBe('GET');
    expect(requestAt(0).headers.get('Authorization')).toBe(`Bearer ${token}`);
    expect(main().getByRole('heading', { name: past.event.name })).toBeVisible();
    expect(main().getByRole('heading', { name: cancelled.event.name })).toBeVisible();
  });

  it('shows populated event details and the historical booking price, quantity, total and status', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    await loaded();

    const card = bookingCard(event.name);
    expect(card.getByRole('img', { name: /monsoon brass live/i })).toHaveAttribute('src', event.imageUrl);
    expect(card.getByText(event.venue)).toBeVisible();
    expect(card.getByText('Music')).toBeVisible();
    expect(card.getByText(/19\s+Aug/i, { selector: 'time' })).toHaveAttribute('datetime', event.dateTime);
    expect(card.getByText(/2 tickets/i)).toBeVisible();
    expect(card.getByText(/₹\s*1,299\.50/)).toBeVisible();
    expect(card.getByText(/₹\s*2,599(?:\.00)?/)).toBeVisible();
    expect(card.getByText(/confirmed/i)).toBeVisible();
    expect(card.queryByText(/₹\s*1,500(?:\.00)?/)).not.toBeInTheDocument();
  });

  it('filters Upcoming, Past and Cancelled bookings without new API requests', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    await loaded();

    chooseTab('Upcoming');
    expect(bookingCard(event.name).getByText(/confirmed/i)).toBeVisible();
    expect(main().queryByRole('heading', { name: past.event.name })).not.toBeInTheDocument();
    expect(main().queryByRole('heading', { name: cancelled.event.name })).not.toBeInTheDocument();
    chooseTab('Past');
    expect(bookingCard(past.event.name).getByText(/confirmed/i)).toBeVisible();
    expect(main().queryByRole('heading', { name: event.name })).not.toBeInTheDocument();
    chooseTab('Cancelled');
    expect(bookingCard(cancelled.event.name).getByText(/cancelled/i)).toBeVisible();
    expect(main().queryByRole('heading', { name: past.event.name })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('offers cancellation only for a confirmed booking before its event starts', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    await loaded();

    expect(bookingCard(event.name).getByRole('button', { name: /cancel booking/i })).toBeEnabled();
    expect(bookingCard(past.event.name).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(bookingCard(cancelled.event.name).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('explains full-booking cancellation and dismisses without a POST', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    await loaded();
    const opener = bookingCard(event.name).getByRole('button', { name: /cancel booking/i });
    const dialog = openConfirmation();

    expect(dialog.getByText(/all 2 tickets/i)).toBeVisible();
    expect(dialog.getByText(event.name)).toBeVisible();
    fireEvent.click(dialog.getByRole('button', { name: /keep booking|go back|close/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cancelRequest()).toHaveLength(0);
    expect(bookingCard(event.name).getByText(/confirmed/i)).toBeVisible();
    expect(opener).toHaveFocus();
  });

  it('posts cancellation, keeps the historical price and moves the booking to Cancelled', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    fetchMock.mockResolvedValueOnce(cancellationReply());
    fetchMock.mockResolvedValueOnce(historyReply([newlyCancelled, past, cancelled]));
    renderHistory();
    await loaded();
    const dialog = openConfirmation();
    fireEvent.click(dialog.getByRole('button', { name: /confirm cancellation|cancel all tickets/i }));

    await waitFor(() => expect(cancelRequest()).toHaveLength(1));
    const request = cancelRequest()[0];
    expect(request.url).toBe(`${baseUrl}/bookings/${confirmed.id}/cancel`);
    expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    expect(request.body).toBeNull();
    await waitFor(() => expect(bookingCard(event.name).getByText(/cancelled/i)).toBeVisible());
    chooseTab('Cancelled');
    const card = bookingCard(event.name);
    expect(card.getByText(/cancelled/i)).toBeVisible();
    expect(card.getByText(/2 tickets/i)).toBeVisible();
    expect(card.getByText(/₹\s*2,599(?:\.00)?/)).toBeVisible();
    expect(card.getByRole('img', { name: /monsoon brass live/i })).toHaveAttribute('src', event.imageUrl);
    expect(requestAt(2).url).toBe(historyUrl);
    expect(requestAt(2).method).toBe('GET');
  });

  it('prevents duplicate cancellation requests while the first is pending', async () => {
    let finish;
    fetchMock.mockResolvedValueOnce(historyReply());
    fetchMock.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    fetchMock.mockResolvedValueOnce(historyReply([newlyCancelled, past, cancelled]));
    renderHistory();
    try {
      await loaded();
      const dialog = openConfirmation();
      const confirm = dialog.getByRole('button', { name: /confirm cancellation|cancel all tickets/i });
      fireEvent.click(confirm);
      expect(confirm).toBeDisabled();
      fireEvent.click(confirm);
      expect(cancelRequest()).toHaveLength(1);
    } finally {
      await act(async () => finish(cancellationReply()));
    }
    expect(cancelRequest()).toHaveLength(1);
  });

  it.each([
    ['conflict', 409, 'Booking cannot be cancelled.'],
    ['forbidden', 403, 'You cannot cancel this booking.'],
    ['unauthorized', 401, 'Authentication required.']
  ])('handles a %s response without falsely marking a booking cancelled', async (_, status, message) => {
    fetchMock.mockResolvedValueOnce(historyReply());
    fetchMock.mockResolvedValueOnce(Response.json({ message }, { status }));
    if (status === 409) fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    await loaded();
    const dialog = openConfirmation();
    fireEvent.click(dialog.getByRole('button', { name: /confirm cancellation|cancel all tickets/i }));

    if (status === 401) {
      expect(await screen.findByRole('heading', { name: /sign in|welcome back/i })).toBeVisible();
    } else {
      expect(await dialog.findByRole('alert')).toHaveTextContent(/cancel|booking/i);
      expect(bookingCard(event.name).getByText(/confirmed/i)).toBeVisible();
    }
    expect(cancelRequest()).toHaveLength(1);
  });

  it('reloads history after a conflict and shows a cancellation made in another session', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'Booking cannot be cancelled.' }, { status: 409 }));
    fetchMock.mockResolvedValueOnce(historyReply([newlyCancelled, past, cancelled]));
    renderHistory();
    await loaded();
    const dialog = openConfirmation();
    fireEvent.click(dialog.getByRole('button', { name: 'Confirm cancellation' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent(/cannot be cancelled/i);
    expect(dialog.getByRole('button', { name: 'Confirm cancellation' })).toBeDisabled();
    fireEvent.click(dialog.getByRole('button', { name: 'Keep booking' }));

    chooseTab('Cancelled');
    expect(await main().findByRole('heading', { name: event.name })).toBeVisible();
    expect(bookingCard(event.name).getByText(/^cancelled$/i)).toBeVisible();
    expect(cancelRequest()).toHaveLength(1);
  });

  it('refreshes inventory when returning to an event after cancellation', async () => {
    let isCancelled = false;
    const detailsUrl = `${baseUrl}/events/${event.id}`;
    fetchMock.mockImplementation(async (input, options) => {
      const { method, url } = new Request(input, options);
      if (method === 'GET' && url === `${baseUrl}/events`) return Response.json({ events: [event] });
      if (method === 'GET' && url === detailsUrl) {
        return Response.json({ event: { ...event, seatsAvailable: isCancelled ? 8 : 6 } });
      }
      if (method === 'GET' && url === historyUrl) {
        return historyReply([isCancelled ? newlyCancelled : confirmed, past, cancelled]);
      }
      if (method === 'POST' && url === `${baseUrl}/bookings/${confirmed.id}/cancel`) {
        isCancelled = true;
        return cancellationReply();
      }
      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    render(<MemoryRouter initialEntries={['/events']}><App /><BrowserBack /></MemoryRouter>);
    fireEvent.click(await main().findByRole('link', { name: event.name }));
    expect(await main().findByText('6 seats available')).toBeVisible();
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name: 'My Bookings' }));
    await loaded();
    fireEvent.click(openConfirmation().getByRole('button', { name: 'Confirm cancellation' }));
    expect(await main().findByText(/^Booking cancelled\.$/)).toHaveAttribute('role', 'status');

    fireEvent.click(screen.getByRole('button', { name: 'Browser Back' }));

    expect(await main().findByText('8 seats available')).toBeVisible();
    expect(main().queryByText('6 seats available')).not.toBeInTheDocument();
    expect(requestAt(-1).url).toBe(detailsUrl);
  });

  it('shows a network error without marking the booking cancelled', async () => {
    fetchMock.mockResolvedValueOnce(historyReply());
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderHistory();
    await loaded();
    const dialog = openConfirmation();
    fireEvent.click(dialog.getByRole('button', { name: /confirm cancellation|cancel all tickets/i }));

    expect(await dialog.findByRole('alert')).toHaveTextContent(/connect|network|try again/i);
    expect(bookingCard(event.name).getByText(/confirmed/i)).toBeVisible();
    expect(cancelRequest()).toHaveLength(1);
  });

  it('announces loading before history is available', async () => {
    let finish;
    fetchMock.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    renderHistory();
    try {
      expect(main().getByRole('status')).toHaveTextContent(/loading/i);
      expect(main().queryByRole('article')).not.toBeInTheDocument();
    } finally {
      await act(async () => finish(historyReply()));
    }
    await loaded();
  });

  it('shows an empty history and an empty selected tab', async () => {
    fetchMock.mockResolvedValueOnce(historyReply([]));
    renderHistory();
    expect(await main().findByText(/no bookings|no tickets/i)).toBeVisible();
    expect(main().queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows a tab-specific empty state when no past bookings exist', async () => {
    fetchMock.mockResolvedValueOnce(historyReply([confirmed]));
    renderHistory();
    await loaded();
    chooseTab('Past');

    expect(main().getByText(/no past bookings|no bookings in past|nothing in past/i)).toBeVisible();
    expect(main().queryByRole('article')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows a loading error and retries the personal history request', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'Internal server error.' }, { status: 500 }));
    fetchMock.mockResolvedValueOnce(historyReply());
    renderHistory();
    expect(await main().findByRole('alert')).toHaveTextContent(/could not|unable|failed/i);
    fireEvent.click(main().getByRole('button', { name: /try again|retry/i }));
    await loaded();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestAt(0).url).toBe(historyUrl);
    expect(requestAt(1).url).toBe(historyUrl);
  });
});
