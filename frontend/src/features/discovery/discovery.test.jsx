import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../app/App.jsx';
import { API_BASE_URL } from '../../config/env.js';
import { saveSession } from '../../lib/auth/session.js';

const token = 'test-only-explore-token';
const eventsUrl = `${API_BASE_URL.replace(/\/+$/, '')}/events`;
const eventYear = new Date().getUTCFullYear() + 1;
const events = [
  {
    id: '507f1f77bcf86cd799439011',
    eventCode: 'BLUE-NOTE',
    name: 'Blue Note Sessions',
    venue: 'Foundry Hall',
    category: 'Jazz & Blues',
    dateTime: `${eventYear}-05-19T12:30:00.000Z`,
    ticketPrice: 1299.5,
    seatsAvailable: 24,
    imageUrl: 'https://posters.example.test/blue-note.jpg'
  },
  {
    id: '507f1f77bcf86cd799439012',
    eventCode: 'LIGHT-REEL',
    name: 'Light Reel Festival',
    venue: 'Riverfront Cinema',
    category: 'Film',
    dateTime: `${eventYear}-05-21T12:30:00.000Z`,
    ticketPrice: 650,
    seatsAvailable: 8,
    imageUrl: 'https://posters.example.test/light-reel.jpg'
  },
  {
    id: '507f1f77bcf86cd799439013',
    eventCode: 'BRASS-ROOM',
    name: 'The Brass Room',
    venue: 'North Pier',
    category: 'Jazz & Blues',
    dateTime: `${eventYear}-05-25T12:30:00.000Z`,
    ticketPrice: 400,
    seatsAvailable: 0,
    imageUrl: 'https://posters.example.test/brass-room.jpg'
  }
];
const emptyMessage = /no upcoming events|no events (yet|available|found)|nothing (scheduled|upcoming)/i;
const posterFallbackMessage = /(?:poster|image).*(?:unavailable|missing)|no (?:event )?(?:poster|image)/i;
let fetchMock;

function CurrentRoute() {
  const { pathname, search } = useLocation();
  return <output aria-label="Current route">{pathname + search}</output>;
}

function renderExplore({ signedIn = true } = {}) {
  if (signedIn) {
    saveSession({
      token,
      user: {
        id: '507f1f77bcf86cd799439099',
        name: 'Alex Morgan',
        email: 'alex@example.test',
        role: 'USER'
      }
    });
  }

  return render(
    <MemoryRouter>
      <App />
      <CurrentRoute />
    </MemoryRouter>
  );
}

function exploreContent() {
  return within(screen.getByRole('main'));
}

function replyWithEvents(records = events) {
  fetchMock.mockResolvedValueOnce(Response.json({ events: records }));
}

function posterWithSource(region, url) {
  return region.queryAllByRole('img').find(poster => poster.getAttribute('src') === url);
}

function expectPosterFallback(region, failedUrl) {
  const fallbackImage = region.queryAllByRole('img').find(poster => {
    const source = poster.getAttribute('src');
    return source && source !== failedUrl;
  });
  const fallbackLabel = region.queryByRole('img', { name: posterFallbackMessage })
    || region.queryByText(posterFallbackMessage);
  expect(fallbackImage || fallbackLabel).toBeVisible();
}

beforeEach(() => {
  sessionStorage.clear();
  fetchMock = vi.fn().mockRejectedValue(new Error('Unexpected Explore API request'));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('Explore homepage', () => {
  it('loads upcoming events with the current session and displays the API event details', async () => {
    replyWithEvents();
    renderExplore();

    const featured = within(await screen.findByRole('region', { name: /featured/i }));
    const event = events[0];
    expect(await featured.findByText(event.name, { exact: true })).toBeVisible();
    expect(featured.getByText(event.venue, { exact: true })).toBeVisible();
    expect(featured.getByText(/₹\s*1,299\.50\b/)).toBeVisible();
    const date = featured.getByText(/\bMay\b/i, { selector: 'time' });
    expect(date).toHaveAttribute('datetime', event.dateTime);
    expect(posterWithSource(featured, event.imageUrl)).toBeVisible();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [input, options] = fetchMock.mock.calls[0];
    const request = new Request(input, options);
    expect(request.url).toBe(eventsUrl);
    expect(request.method).toBe('GET');
    expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  });

  it('selects the featured event from the current response and includes subsequent events', async () => {
    const records = events.slice(1);
    replyWithEvents(records);
    renderExplore();

    const featured = within(await screen.findByRole('region', { name: /featured/i }));
    expect(await featured.findByText(records[0].name, { exact: true })).toBeVisible();
    expect(featured.queryByText(records[1].name, { exact: true })).not.toBeInTheDocument();

    const upcoming = within(screen.getByRole('region', { name: /upcoming/i }));
    expect(upcoming.getByText(records[1].name, { exact: true })).toBeVisible();
    expect(upcoming.queryByText(events[0].name, { exact: true })).not.toBeInTheDocument();
    expect(featured.queryByText(events[0].name, { exact: true })).not.toBeInTheDocument();
  });

  it('lists subsequent upcoming events in the order returned by the API', async () => {
    replyWithEvents();
    renderExplore();

    const upcoming = within(await screen.findByRole('region', { name: /upcoming/i }));
    const earlier = await upcoming.findByText(events[1].name, { exact: true });
    const later = upcoming.getByText(events[2].name, { exact: true });
    expect(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('opens the event catalog from the hero call to action', async () => {
    replyWithEvents();
    renderExplore();

    const cta = exploreContent().getByRole('link', { name: /explore events|browse events|view (all )?events/i });
    expect(cta).toHaveAttribute('href', '/events');
    fireEvent.click(cta);

    expect(await screen.findByRole('heading', { level: 1, name: /upcoming events|^events$/i })).toBeVisible();
    expect(screen.getByLabelText('Current route')).toHaveTextContent(/^\/events$/);
  });

  it('opens the catalog with the category selected on Explore', async () => {
    replyWithEvents();
    renderExplore();

    const categories = within(await screen.findByRole('region', { name: /categor/i }));
    const category = await categories.findByRole('link', { name: 'Jazz & Blues' });
    fireEvent.click(category);

    expect(await screen.findByRole('heading', { level: 1, name: /upcoming events|^events$/i })).toBeVisible();
    const destination = new URL(screen.getByLabelText('Current route').textContent, 'https://eventra.example.test');
    expect(destination.pathname).toBe('/events');
    expect(destination.searchParams.get('category')).toBe('Jazz & Blues');
  });

  it('filters the catalog from an Explore category and restores all events when cleared', async () => {
    replyWithEvents();
    replyWithEvents(events.filter(event => event.category === 'Jazz & Blues'));
    renderExplore();

    const categories = within(await screen.findByRole('region', { name: /categor/i }));
    fireEvent.click(await categories.findByRole('link', { name: 'Jazz & Blues' }));

    const results = within(await screen.findByRole('region', { name: 'Event results' }));
    expect(results.getByRole('heading', { name: events[0].name })).toBeVisible();
    expect(results.getByRole('heading', { name: events[2].name })).toBeVisible();
    expect(results.queryByRole('heading', { name: events[1].name })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove category filter' }));

    expect(await results.findByRole('heading', { name: events[1].name })).toBeVisible();
    expect(screen.getByLabelText('Current route')).toHaveTextContent(/^\/events$/);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not request protected event data for a signed-out visitor', () => {
    renderExplore({ signedIn: false });

    expect(exploreContent().getByRole('heading', { level: 1, name: 'Life happens live.' })).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows a loading announcement while the API request is pending', async () => {
    let resolveRequest;
    fetchMock.mockReturnValueOnce(new Promise(resolve => { resolveRequest = resolve; }));
    renderExplore();

    try {
      expect(exploreContent().getByRole('status')).toHaveTextContent(/loading/i);
      expect(exploreContent().queryByText(emptyMessage)).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => { resolveRequest(Response.json({ events })); });
    }

    expect(await screen.findByRole('region', { name: /featured/i })).toBeVisible();
    expect(exploreContent().queryByText(/loading/i)).not.toBeInTheDocument();
  });

  it('shows an empty state when the API returns no upcoming events', async () => {
    replyWithEvents([]);
    renderExplore();

    expect(await exploreContent().findByText(emptyMessage)).toBeVisible();
    expect(exploreContent().queryByRole('alert')).not.toBeInTheDocument();
    expect(exploreContent().queryByText(/loading/i)).not.toBeInTheDocument();
  });

  it('offers a retry after an API failure and shows events when the retry succeeds', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ message: 'Internal server error.' }, { status: 500 }));
    replyWithEvents();
    renderExplore();

    const alert = await exploreContent().findByRole('alert');
    expect(alert).toBeVisible();
    expect(alert).toHaveTextContent(/error|unable|could not|couldn.t|failed|went wrong/i);
    expect(exploreContent().queryByText(emptyMessage)).not.toBeInTheDocument();
    fireEvent.click(exploreContent().getByRole('button', { name: /retry|try again/i }));

    const featured = within(await screen.findByRole('region', { name: /featured/i }));
    expect(await featured.findByText(events[0].name, { exact: true })).toBeVisible();
    expect(exploreContent().queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const [input, options] of fetchMock.mock.calls) {
      expect(new Request(input, options).url).toBe(eventsUrl);
    }
  });

  it.each(['missing', 'broken'])('shows a fallback for a %s event poster', async kind => {
    const event = { ...events[0] };
    if (kind === 'missing') delete event.imageUrl;
    replyWithEvents([event]);
    renderExplore();

    const featured = within(await screen.findByRole('region', { name: /featured/i }));
    expect(await featured.findByText(event.name, { exact: true })).toBeVisible();
    if (kind === 'broken') {
      const poster = posterWithSource(featured, event.imageUrl);
      expect(poster).toBeVisible();
      fireEvent.error(poster);
      expect(posterWithSource(featured, event.imageUrl)).toBeUndefined();
    }

    expectPosterFallback(featured, event.imageUrl);
    expect(featured.getByText(event.name, { exact: true })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
