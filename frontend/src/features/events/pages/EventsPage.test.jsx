import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../../app/App.jsx';
import { API_BASE_URL } from '../../../config/env.js';
import { saveSession } from '../../../lib/auth/session.js';

const token = 'test-only-catalog-token';
const eventsUrl = `${API_BASE_URL.replace(/\/+$/, '')}/events`;
const now = new Date(2032, 7, 14, 12);
const event = {
  id: '507f1f77bcf86cd799439011',
  eventCode: 'MONSOON-BRASS',
  name: 'Monsoon Brass Live',
  category: 'MUSIC',
  venue: 'Foundry Hall, Bengaluru',
  dateTime: new Date(2032, 7, 19, 19, 30).toISOString(),
  ticketPrice: 1299.5,
  seatsAvailable: 7,
  imageUrl: 'https://posters.example.test/monsoon-brass.jpg'
};
const laterEvent = {
  ...event,
  id: '507f1f77bcf86cd799439012',
  eventCode: 'COURTYARD-SHORTS',
  name: 'Courtyard Shorts',
  category: 'FILM',
  dateTime: new Date(2032, 7, 21, 18).toISOString()
};
const bookingLabel = /\bbook\b/i;
const closedBookingLabel = /\bbook\b|sold out|started|unavailable/i;
let fetchMock;

function currentPath() {
  return screen.getByLabelText('Current page').textContent;
}

function CurrentPage() {
  const { pathname } = useLocation();
  return <output aria-label="Current page">{pathname}</output>;
}

function renderCatalog() {
  return render(
    <MemoryRouter initialEntries={['/events']}>
      <App />
      <CurrentPage />
    </MemoryRouter>
  );
}

function responseWithEvents(events) {
  return Response.json({ events });
}

function mockCatalogNavigation() {
  fetchMock.mockImplementation(async (input, options) => {
    const { method, url } = new Request(input, options);
    if (method === 'GET' && url === eventsUrl) return responseWithEvents([event, laterEvent]);
    if (method === 'GET' && url === `${eventsUrl}/${laterEvent.id}`) return Response.json({ event: laterEvent });
    throw new Error(`Unexpected request: ${method} ${url}`);
  });
}

async function eventCard(name = event.name) {
  const heading = await screen.findByRole('heading', { name });
  const article = heading.closest('article');
  expect(article).toBeVisible();
  return within(article);
}

function expectCatalogRequests(count) {
  expect(fetchMock).toHaveBeenCalledTimes(count);
  for (const [input, options] of fetchMock.mock.calls) {
    const request = new Request(input, options);
    expect(request.url).toBe(eventsUrl);
    expect(request.method).toBe('GET');
    expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  }
}

function expectBookingDisabled(card) {
  const action = card.queryByRole('button', { name: closedBookingLabel })
    ?? card.getByRole('link', { name: closedBookingLabel });
  expect(action).toBeVisible();
  if (action.getAttribute('aria-disabled') !== 'true') expect(action).toBeDisabled();

  fireEvent.click(action);

  expect(currentPath()).toBe('/events');
  expectCatalogRequests(1);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  sessionStorage.clear();
  saveSession({
    token,
    user: {
      id: '507f1f77bcf86cd799439099',
      name: 'Alex Morgan',
      email: 'alex@example.test',
      role: 'USER'
    }
  });
  fetchMock = vi.fn().mockRejectedValue(new Error('Unexpected event catalog request'));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Event catalog at /events', () => {
  it('requests upcoming events and lists the full response in API order', async () => {
    const records = Array.from({ length: 6 }, (_, index) => ({
      ...event,
      id: `507f1f77bcf86cd79943901${index}`,
      eventCode: `NIGHT-${index}`,
      name: `Live at the Foundry — Night ${index + 1}`,
      dateTime: new Date(2032, 7, 19 + index, 19, 30).toISOString()
    }));
    fetchMock.mockResolvedValueOnce(responseWithEvents(records));
    renderCatalog();

    const results = within(await screen.findByRole('region', { name: 'Event results' }));
    const cards = results.getAllByRole('article');
    expect(cards).toHaveLength(records.length);
    expect(cards.map(card => within(card).getByRole('heading').textContent.trim()))
      .toEqual(records.map(record => record.name));
    expectCatalogRequests(1);
  });

  it('displays the poster, name, category, venue, date and time, price, and available seats', async () => {
    fetchMock.mockResolvedValueOnce(responseWithEvents([event]));
    renderCatalog();

    const card = await eventCard();
    expect(card.getByRole('img', { name: /monsoon brass live/i })).toHaveAttribute('src', event.imageUrl);
    expect(card.getByRole('heading', { name: event.name })).toBeVisible();
    expect(card.getByText(/^music$/i)).toBeVisible();
    expect(card.getByText(event.venue)).toBeVisible();
    const time = card.getByText(/\b19\s+Aug\b/i, { selector: 'time' });
    expect(time).toHaveAttribute('datetime', event.dateTime);
    expect(time).toHaveTextContent(/7:30\s*p\.?m\.?|19:30/i);
    expect(card.getByText(/^₹\s*1,299\.50$/)).toBeVisible();
    const article = card.getByRole('heading', { name: event.name }).closest('article');
    expect(article).toHaveTextContent(/\b7\s+(?:seats?|tickets?)\b|(?:seats|tickets)\s+(?:left|available|remaining)\s*:?\s*7\b/i);
  });

  it('formats Indian digit grouping and displays a zero-price ticket as Free', async () => {
    const freeEvent = { ...laterEvent, ticketPrice: 0 };
    fetchMock.mockResolvedValueOnce(responseWithEvents([{ ...event, ticketPrice: 123456.75 }, freeEvent]));
    renderCatalog();

    expect((await eventCard()).getByText(/^₹\s*1,23,456\.75$/)).toBeVisible();
    expect((await eventCard(freeEvent.name)).getByText(/^Free$/i)).toBeVisible();
  });

  it.each(['missing', 'broken'])('uses distinct local fallbacks for %s posters in different categories', async kind => {
    const musicEvent = { ...event };
    const theatreEvent = {
      ...event,
      id: '507f1f77bcf86cd799439012',
      eventCode: 'LAST-LOCAL',
      name: 'The Last Local',
      category: 'THEATRE',
      imageUrl: 'https://posters.example.test/last-local.jpg'
    };
    if (kind === 'missing') {
      delete musicEvent.imageUrl;
      delete theatreEvent.imageUrl;
    }
    fetchMock.mockResolvedValueOnce(responseWithEvents([musicEvent, theatreEvent]));
    renderCatalog();

    const fallbackPaths = [];
    for (const record of [musicEvent, theatreEvent]) {
      const card = await eventCard(record.name);
      if (kind === 'broken') {
        const poster = card.getByRole('img', { name: new RegExp(record.name, 'i') });
        expect(poster).toHaveAttribute('src', record.imageUrl);
        fireEvent.error(poster);
      }

      const article = card.getByRole('heading', { name: record.name }).closest('article');
      const fallback = article.querySelector('img');
      expect(fallback).toBeVisible();
      const fallbackUrl = new URL(fallback.getAttribute('src'), window.location.href);
      expect(fallbackUrl.origin).toBe(window.location.origin);
      fallbackPaths.push(fallbackUrl.pathname);
      expect(card.getByText(/poster unavailable/i)).toBeVisible();
    }
    expect(new Set(fallbackPaths).size).toBe(2);
  });

  it('keeps a sold-out event visible and disables its booking action', async () => {
    fetchMock.mockResolvedValueOnce(responseWithEvents([{ ...event, seatsAvailable: 0 }]));
    renderCatalog();

    const card = await eventCard();
    expect(card.getAllByText(/^sold out$/i)[0]).toBeVisible();
    expectBookingDisabled(card);
  });

  it.each([
    ['already started', -60_000],
    ['starting now', 0]
  ])('disables booking for an event %s even when it still has seats', async (_, offset) => {
    const started = { ...event, dateTime: new Date(now.getTime() + offset).toISOString() };
    // A catalog response can become stale across the event start boundary.
    fetchMock.mockResolvedValueOnce(responseWithEvents([started]));
    renderCatalog();

    const card = await eventCard();
    expectBookingDisabled(card);
  });

  it('opens the selected event by ID', async () => {
    mockCatalogNavigation();
    renderCatalog();

    const card = await eventCard(laterEvent.name);
    fireEvent.click(card.getByRole('link', { name: laterEvent.name }));

    await waitFor(() => expect(currentPath()).toBe(`/events/${laterEvent.id}`));
    expect(await screen.findByRole('link', { name: 'Book tickets' })).toHaveAttribute('href', `/events/${laterEvent.id}/book`);
  });

  it('opens booking for the correct available event by ID', async () => {
    mockCatalogNavigation();
    renderCatalog();

    const card = await eventCard(laterEvent.name);
    const action = card.queryByRole('button', { name: bookingLabel }) ?? card.getByRole('link', { name: bookingLabel });
    expect(action).toBeEnabled();
    expect(action).not.toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(action);

    await waitFor(() => expect(currentPath()).toBe(`/events/${laterEvent.id}/book`));
    const dialog = within(await screen.findByRole('dialog', { name: 'Book tickets' }));
    await waitFor(() => expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeEnabled());
  });

  it('announces loading while a pending request has no results', async () => {
    let finishRequest;
    fetchMock.mockReturnValueOnce(new Promise(resolve => { finishRequest = resolve; }));
    renderCatalog();
    const main = within(screen.getByRole('main'));

    try {
      expect(main.getByRole('status')).toHaveTextContent(/loading upcoming events/i);
      expect(main.queryByRole('article')).not.toBeInTheDocument();
      expect(main.queryByText(/no upcoming events/i)).not.toBeInTheDocument();
      expectCatalogRequests(1);
    } finally {
      await act(async () => { finishRequest(responseWithEvents([event])); });
    }

    await eventCard();
    expect(main.getByRole('status')).toHaveTextContent(/1 upcoming event/i);
  });

  it('shows an empty catalog when the API returns an empty list', async () => {
    fetchMock.mockResolvedValueOnce(responseWithEvents([]));
    renderCatalog();

    const main = within(screen.getByRole('main'));
    expect(await main.findByText(/no upcoming events/i)).toBeVisible();
    expect(main.queryByRole('article')).not.toBeInTheDocument();
    expect(main.queryByRole('alert')).not.toBeInTheDocument();
    expectCatalogRequests(1);
  });

  it('announces an API error and restores the catalog after a successful retry', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'Internal server error.' }, { status: 500 }));
    fetchMock.mockResolvedValueOnce(responseWithEvents([event]));
    renderCatalog();

    const main = within(screen.getByRole('main'));
    expect(await main.findByRole('alert')).toHaveTextContent(/could not load events/i);
    expect(main.queryByText(/no upcoming events/i)).not.toBeInTheDocument();
    expectCatalogRequests(1);
    fireEvent.click(main.getByRole('button', { name: /retry|try again/i }));

    await eventCard();
    expect(main.queryByRole('alert')).not.toBeInTheDocument();
    expectCatalogRequests(2);
  });
});
