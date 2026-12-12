import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../../app/App.jsx';
import { API_BASE_URL } from '../../../config/env.js';
import { saveSession } from '../../../lib/auth/session.js';

const now = new Date('2032-08-14T12:00:00.000Z');
const token = 'test-only-booking-token';
const event = {
  id: '507f1f77bcf86cd799439011',
  eventCode: 'MONSOON-BRASS',
  name: 'Monsoon Brass Live',
  category: 'MUSIC',
  venue: 'Foundry Hall, Bengaluru',
  dateTime: '2032-08-19T14:00:00.000Z',
  ticketPrice: 1299.5,
  seatsAvailable: 3,
  imageUrl: 'https://posters.example.test/monsoon-brass.jpg'
};
const booking = {
  id: '507f1f77bcf86cd799439021',
  userId: '507f1f77bcf86cd799439099',
  eventId: event.id,
  tickets: 2,
  ticketPriceAtBooking: event.ticketPrice,
  totalPrice: 2599,
  status: 'CONFIRMED',
  bookedAt: '2032-08-14T12:00:00.000Z',
  cancelledAt: null
};
const baseUrl = API_BASE_URL.replace(/\/+$/, '');
const bookingUrl = `${baseUrl}/events/${event.id}/book`;
const eventsUrl = `${baseUrl}/events`;
const eventDetailsUrl = `${baseUrl}/events/${event.id}`;
let fetchMock;
let getDetail;
let postBooking;

function RouteObserver() {
  const { pathname } = useLocation();
  return <output aria-label="Current route">{pathname}</output>;
}

function renderEvent(selectedEvent = event) {
  getDetail.mockImplementation(() => Response.json({ event: selectedEvent }));
  render(
    <MemoryRouter initialEntries={[{ pathname: `/events/${event.id}`, state: { event: selectedEvent } }]}>
      <App />
      <RouteObserver />
    </MemoryRouter>
  );
}

function route() {
  return screen.getByLabelText('Current route').textContent;
}

function bookingRequests() {
  return fetchMock.mock.calls
    .map(([input, options]) => new Request(input, options))
    .filter(request => request.url === bookingUrl && request.method === 'POST');
}

function quantity() {
  return screen.getByRole('spinbutton', { name: /tickets|quantity/i });
}

async function openDialog() {
  const trigger = await within(screen.getByRole('main')).findByRole('link', { name: 'Book tickets' });
  fireEvent.click(trigger);
  expect(route()).toBe(`/events/${event.id}/book`);
  return await screen.findByRole('dialog', { name: /book tickets/i });
}

function changeQuantity(value) {
  fireEvent.change(quantity(), { target: { value } });
}

function submit(dialog) {
  fireEvent.click(dialog.getByRole('button', { name: /confirm booking|book (?:tickets|now)/i }));
}

function successReply(record = booking) {
  return Response.json({ booking: record }, { status: 201 });
}

function availabilityReply(seatsAvailable) {
  return Response.json({ event: { ...event, seatsAvailable } });
}

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  sessionStorage.clear();
  saveSession({
    token,
    user: { id: booking.userId, name: 'Alex Morgan', email: 'alex@example.test', role: 'USER' }
  });
  getDetail = vi.fn(() => Response.json({ event }));
  postBooking = vi.fn().mockRejectedValue(new Error('Unexpected booking submission'));
  fetchMock = vi.fn(async (input, options) => {
    const { method, url } = new Request(input, options);
    if (method === 'GET' && url === eventsUrl) return Response.json({ events: [event] });
    if (method === 'GET' && url === eventDetailsUrl) return getDetail();
    if (method === 'POST' && url === bookingUrl) return postBooking();
    if (method === 'GET' && url === `${baseUrl}/bookings/me`) return Response.json({ bookings: [] });
    throw new Error(`Unexpected request: ${method} ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Event ticket booking dialog', () => {
  it('opens from the selected event and shows the event, price and available seats', async () => {
    renderEvent();
    const dialog = within(await openDialog());

    expect(dialog.getByText(event.name)).toBeVisible();
    expect(dialog.getByText(event.venue)).toBeVisible();
    expect(dialog.getByText(/3 seats? (?:available|left)/i)).toBeVisible();
    expect(dialog.getByText(/₹\s*1,299\.50 per ticket/)).toBeVisible();
    expect(dialog.getByRole('img', { name: /poster for monsoon brass live/i })).toHaveAttribute('src', event.imageUrl);
    expect(dialog.getByText('Music')).toBeVisible();
    expect(dialog.getByText(/19\s+Aug/i, { selector: 'time' })).toHaveAttribute('datetime', event.dateTime);
    expect(quantity()).toHaveValue(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getDetail).toHaveBeenCalledTimes(1);
    expect(bookingRequests()).toHaveLength(0);
  });

  it('closes with Escape and restores focus to the booking trigger', async () => {
    renderEvent();
    const dialog = await openDialog();
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(dialog, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(route()).toBe(`/events/${event.id}`);
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Book tickets' })).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getDetail).toHaveBeenCalledTimes(1);
    expect(bookingRequests()).toHaveLength(0);
  });

  it('closes using its accessible close control without sending a request', async () => {
    renderEvent();
    const dialog = within(await openDialog());

    fireEvent.click(dialog.getByRole('button', { name: /close|cancel/i }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(route()).toBe(`/events/${event.id}`);
    expect(bookingRequests()).toHaveLength(0);
  });

  it('limits ticket quantity to available inventory and updates the total in paise', async () => {
    renderEvent();
    const dialog = within(await openDialog());
    expect(quantity()).toHaveAttribute('min', '1');
    expect(quantity()).toHaveAttribute('max', '3');
    const estimate = dialog.getByRole('status', { name: 'Estimated total' });
    expect(estimate).toHaveTextContent(/^₹\s*1,299\.50$/);

    changeQuantity('3');

    expect(quantity()).toHaveValue(3);
    expect(estimate).toHaveTextContent(/^₹\s*3,898\.50$/);
    expect(bookingRequests()).toHaveLength(0);
  });

  it.each(['0', '-1', '1.5', '4', '9007199254740992', ''])('rejects invalid quantity %s before requesting a booking', async value => {
    renderEvent();
    const dialog = within(await openDialog());
    changeQuantity(value);

    submit(dialog);

    expect(bookingRequests()).toHaveLength(0);
    expect(dialog.getByRole('alert')).toHaveTextContent(/ticket|quantity|seat|available|whole number/i);
    expect(screen.queryByText(/booking confirmed/i)).not.toBeInTheDocument();
  });

  it('posts only the requested ticket count using the signed-in session', async () => {
    postBooking.mockResolvedValueOnce(successReply());
    renderEvent();
    const dialog = within(await openDialog());
    getDetail.mockResolvedValueOnce(availabilityReply(1));
    changeQuantity('2');

    submit(dialog);

    await waitFor(() => expect(bookingRequests()).toHaveLength(1));
    const request = bookingRequests()[0];
    expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    expect(request.headers.get('Content-Type')).toMatch(/application\/json/i);
    expect(await request.json()).toEqual({ tickets: 2 });
    await screen.findByRole('status', { name: /booking confirmed/i });
    expect(bookingRequests()).toHaveLength(1);
  });

  it('confirms a successful booking with the server total and updates availability', async () => {
    postBooking.mockResolvedValueOnce(successReply({ ...booking, ticketPriceAtBooking: 1300.25, totalPrice: 2600.5 }));
    renderEvent();
    const dialog = within(await openDialog());
    getDetail.mockResolvedValueOnce(availabilityReply(0));
    changeQuantity('2');
    submit(dialog);

    const confirmation = await screen.findByRole('status', { name: /booking confirmed/i });
    expect(confirmation).toHaveTextContent(event.name);
    expect(confirmation).toHaveTextContent(/2 tickets/i);
    expect(confirmation).toHaveTextContent(/₹\s*2,600\.50/);
    expect(confirmation).toHaveTextContent(booking.id);
    const receipt = within(screen.getByRole('dialog', { name: 'Booking confirmed' }));
    const myBookings = receipt.getByRole('link', { name: 'My Bookings' });
    expect(myBookings).toHaveAttribute('href', '/bookings');
    const details = within(screen.getByRole('main'));
    expect(await details.findByText(/^0 seats available$/i)).toBeVisible();
    const refresh = new Request(...fetchMock.mock.calls[2]);
    expect(refresh.method).toBe('GET');
    expect(refresh.url).toBe(eventDetailsUrl);
    expect(bookingRequests()).toHaveLength(1);

    fireEvent.click(myBookings);
    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeVisible();
  });

  it('prevents duplicate submissions while the booking request is pending', async () => {
    const pending = deferred();
    postBooking.mockReturnValueOnce(pending.promise);
    renderEvent();
    try {
      const dialog = within(await openDialog());
      getDetail.mockResolvedValueOnce(availabilityReply(2));
      const confirm = dialog.getByRole('button', { name: 'Confirm booking' });
      fireEvent.click(confirm);
      expect(confirm).toBeDisabled();
      fireEvent.click(confirm);
      fireEvent.submit(confirm.form);
      expect(bookingRequests()).toHaveLength(1);
    } finally {
      await act(async () => pending.resolve(successReply({ ...booking, tickets: 1, totalPrice: 1299.5 })));
    }
    expect(bookingRequests()).toHaveLength(1);
  });

  it('handles a concurrent seat conflict and refreshes availability', async () => {
    postBooking.mockResolvedValueOnce(Response.json({ message: 'Event has started or has insufficient seats.' }, { status: 409 }));
    renderEvent();
    const dialog = within(await openDialog());
    getDetail.mockResolvedValueOnce(availabilityReply(1));
    changeQuantity('2');
    submit(dialog);

    expect(await dialog.findByRole('alert')).toHaveTextContent(/seat|availability|sold out|conflict/i);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    const refresh = new Request(...fetchMock.mock.calls[2]);
    expect(refresh.method).toBe('GET');
    expect(refresh.url).toBe(eventDetailsUrl);
    expect(refresh.headers.get('Authorization')).toBe(`Bearer ${token}`);
    expect(await dialog.findByText(/1 seat (?:available|left)/i)).toBeVisible();
    expect(screen.queryByText(/booking confirmed/i)).not.toBeInTheDocument();
    expect(bookingRequests()).toHaveLength(1);

    changeQuantity('1');
    expect(bookingRequests()).toHaveLength(1);
    postBooking.mockResolvedValueOnce(successReply({ ...booking, tickets: 1, totalPrice: 1299.5 }));
    getDetail.mockResolvedValueOnce(availabilityReply(0));
    submit(dialog);

    expect(await screen.findByRole('status', { name: /booking confirmed/i })).toBeVisible();
    expect(bookingRequests()).toHaveLength(2);
    expect(await bookingRequests()[1].json()).toEqual({ tickets: 1 });
  });

  it.each([
    ['sold out', { seatsAvailable: 0 }],
    ['started', { dateTime: now.toISOString() }]
  ])('does not offer booking for a %s event', async (_, changes) => {
    renderEvent({ ...event, ...changes });
    expect(await screen.findByRole('button', { name: /sold out|event started/i })).toBeDisabled();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
    expect(bookingRequests()).toHaveLength(0);
  });

  it('blocks submission when the event reaches its start time with the dialog open', async () => {
    renderEvent();
    const dialog = within(await openDialog());
    vi.setSystemTime(new Date(event.dateTime));

    submit(dialog);

    expect(dialog.getByText('Event started')).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
    expect(bookingRequests()).toHaveLength(0);
  });

  it('restores focus to the catalog booking link when the dialog was opened there', async () => {
    render(<MemoryRouter initialEntries={['/events']}><App /><RouteObserver /></MemoryRouter>);
    await screen.findByRole('heading', { name: event.name });
    const dialog = within(await openDialog());
    fireEvent.click(dialog.getByRole('button', { name: 'Close' }));

    expect(route()).toBe('/events');
    const results = within(await screen.findByRole('region', { name: 'Event results' }));
    expect(results.getByRole('link', { name: 'Book tickets' })).toHaveFocus();
    expect(bookingRequests()).toHaveLength(0);
  });

  it.each([
    ['server', () => Response.json({ message: 'Internal server error.' }, { status: 500 }), true],
    ['network', () => Promise.reject(new TypeError('Failed to fetch')), false]
  ])('shows a %s failure and keeps booking unconfirmed', async (_, reply, canRetry) => {
    postBooking.mockImplementationOnce(reply);
    renderEvent();
    const dialog = within(await openDialog());
    submit(dialog);

    expect(await dialog.findByRole('alert')).toHaveTextContent(/unable|could not|failed|connection|try again/i);
    expect(screen.queryByText(/booking confirmed/i)).not.toBeInTheDocument();
    const submitButton = dialog.getByRole('button', { name: /confirm booking|book (?:tickets|now)/i });
    if (canRetry) expect(submitButton).toBeEnabled();
    else expect(submitButton).toBeDisabled();
    expect(bookingRequests()).toHaveLength(1);
  });

  it('keeps focus inside the dialog when tabbing through booking controls', async () => {
    renderEvent();
    const dialog = await openDialog();
    const close = within(dialog).getByRole('button', { name: /close|cancel/i });
    const confirm = within(dialog).getByRole('button', { name: 'Confirm booking' });
    close.focus();

    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });

    expect(confirm).toHaveFocus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(close).toHaveFocus();
  });
});
