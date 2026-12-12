import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../../app/App.jsx';
import { API_BASE_URL } from '../../../config/env.js';
import { saveSession } from '../../../lib/auth/session.js';

const token = 'test-only-selection-token';
const event = {
  id: '507f1f77bcf86cd799439011',
  eventCode: 'MONSOON-BRASS',
  name: 'Monsoon Brass Live',
  category: 'MUSIC',
  venue: 'Foundry Hall, Bengaluru',
  dateTime: '2032-08-19T14:00:00.000Z',
  ticketPrice: 1299.5,
  seatsAvailable: 7,
  imageUrl: 'https://posters.example.test/monsoon-brass.jpg'
};
const detailsUrl = `${API_BASE_URL.replace(/\/+$/, '')}/events/${event.id}`;
let fetchMock;

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

function eventReply(record = event) {
  return Response.json({ event: record });
}

function renderSelection({ booking = false, selectedEvent = null } = {}) {
  return render(
    <MemoryRouter initialEntries={[{
      pathname: `/events/${event.id}${booking ? '/book' : ''}`,
      state: selectedEvent ? { event: selectedEvent } : null
    }]}>
      <App />
    </MemoryRouter>
  );
}

function expectDetailRequest(count = 1) {
  expect(fetchMock).toHaveBeenCalledTimes(count);
  for (const [input, options] of fetchMock.mock.calls) {
    const request = new Request(input, options);
    expect(request.url).toBe(detailsUrl);
    expect(request.method).toBe('GET');
    expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2032-08-14T12:00:00.000Z'));
  sessionStorage.clear();
  saveSession({
    token,
    user: { id: '507f1f77bcf86cd799439099', name: 'Alex Morgan', email: 'alex@example.test', role: 'USER' }
  });
  fetchMock = vi.fn().mockRejectedValue(new Error('Unexpected selection request'));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Direct event links', () => {
  it.each([false, true])('loads a direct event URL without navigation state (booking: %s)', async booking => {
    fetchMock.mockResolvedValueOnce(eventReply());
    renderSelection({ booking });

    const main = within(screen.getByRole('main'));
    expect((await main.findAllByRole('heading', { name: event.name }))[0]).toBeVisible();
    expect(main.getAllByText(event.venue)[0]).toBeVisible();
    expect(main.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/events');
    if (booking) {
      const dialog = within(await screen.findByRole('dialog', { name: 'Book tickets' }));
      expect(dialog.getByText(event.name)).toBeVisible();
      expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeEnabled();
    }
    expectDetailRequest();
  });

  it('reloads event details after a page refresh without router state', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(eventReply()));
    const first = renderSelection();
    expect(await screen.findByRole('heading', { name: event.name })).toBeVisible();
    first.unmount();

    renderSelection();

    expect(await screen.findByRole('heading', { name: event.name })).toBeVisible();
    expectDetailRequest(2);
  });

  it('previews navigation state, then revalidates event details before booking', async () => {
    const pending = deferred();
    fetchMock.mockReturnValueOnce(pending.promise);
    renderSelection({ selectedEvent: { ...event, seatsAvailable: 7, name: 'Preview name' } });

    const main = within(screen.getByRole('main'));
    expect(main.getByRole('heading', { name: 'Preview name' })).toBeVisible();
    expectDetailRequest();
    expect(main.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();

    await act(async () => { pending.resolve(eventReply({ ...event, seatsAvailable: 0 })); });

    expect(main.getByRole('heading', { name: event.name })).toBeVisible();
    expect(main.getAllByText(/sold out/i)[0]).toBeVisible();
    expect(main.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
  });

  it.each([
    ['a direct details link', false, null],
    ['a preview', false, event],
    ['a direct booking link', true, null]
  ])('does not offer booking when %s is unavailable', async (_, booking, selectedEvent) => {
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'Event not found.' }, { status: 404 }));
    renderSelection({ booking, selectedEvent });

    const main = within(screen.getByRole('main'));
    expect(await main.findByText(/no longer available|event not found|unavailable/i)).toBeVisible();
    expect(main.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm booking' })).not.toBeInTheDocument();
    expectDetailRequest();
  });

  it('shows loading while fetching a direct link', async () => {
    const pending = deferred();
    fetchMock.mockReturnValueOnce(pending.promise);
    renderSelection();

    const main = within(screen.getByRole('main'));
    try {
      expect(main.getByRole('status')).toHaveTextContent(/loading|checking/i);
      expect(main.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
      expectDetailRequest();
    } finally {
      await act(async () => { pending.resolve(eventReply()); });
    }
  });

  it('shows an API error and recovers when the user retries', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'Internal server error.' }, { status: 500 }));
    fetchMock.mockResolvedValueOnce(eventReply());
    renderSelection();

    const main = within(screen.getByRole('main'));
    expect(await main.findByRole('alert')).toHaveTextContent(/could not load|try again|error/i);
    expect(main.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
    fireEvent.click(main.getByRole('button', { name: /retry|try again/i }));

    await waitFor(() => expect(main.getByRole('heading', { name: event.name })).toBeVisible());
    expect(main.queryByRole('alert')).not.toBeInTheDocument();
    expectDetailRequest(2);
  });
});
