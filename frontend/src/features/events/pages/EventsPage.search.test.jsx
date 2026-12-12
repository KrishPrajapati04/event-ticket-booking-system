import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../../app/App.jsx';
import { API_BASE_URL } from '../../../config/env.js';
import { saveSession } from '../../../lib/auth/session.js';

const token = 'test-only-event-search-token';
const eventsUrl = `${API_BASE_URL.replace(/\/+$/, '')}/events`;
const searchUrl = `${eventsUrl}/search`;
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
const film = {
  ...event,
  id: '507f1f77bcf86cd799439012',
  eventCode: 'COURTYARD-SHORTS',
  name: 'Courtyard Shorts',
  category: 'FILM',
  venue: 'Courtyard Cinema, Pune',
  dateTime: '2032-08-21T13:00:00.000Z',
  ticketPrice: 650
};
const freeEvent = {
  ...film,
  id: '507f1f77bcf86cd799439013',
  eventCode: 'OPEN-COURTYARD',
  name: 'Open Courtyard Screening',
  dateTime: '2032-08-22T13:00:00.000Z',
  ticketPrice: 0
};
const catalog = [event, film, freeEvent];
const fieldLabels = {
  name: /event name|search by name/i,
  venue: /^venue$/i,
  category: /^category$/i,
  startDate: /start date/i,
  endDate: /end date/i,
  minPrice: /minimum price/i,
  maxPrice: /maximum price/i
};
const combinedFilters = {
  name: 'Monsoon', venue: event.venue, category: 'MUSIC',
  startDate: '2032-08-19', endDate: '2032-08-20', minPrice: '900', maxPrice: '1500'
};
const noResults = /no (?:matching )?(?:events|results)|nothing (?:matches|found)/i;
let fetchMock;

function BrowserHistory() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label="Catalog URL">{pathname + search}</output>
      <button type="button" onClick={() => navigate(-1)}>Browser back</button>
      <button type="button" onClick={() => navigate(1)}>Browser forward</button>
    </>
  );
}

function renderCatalog(path = '/events') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <BrowserHistory />
    </MemoryRouter>
  );
}

function currentUrl() {
  return new URL(screen.getByLabelText('Catalog URL').textContent, 'https://eventra.example.test');
}

function main() {
  return within(screen.getByRole('main'));
}

function response(events) {
  return Response.json({ events });
}

function mockEvents(searchReply = () => response([event])) {
  fetchMock.mockImplementation((input, options) => {
    const url = new URL(new Request(input, options).url);
    if (url.href === eventsUrl) return Promise.resolve(response(catalog));
    if (url.origin + url.pathname === searchUrl) return Promise.resolve().then(() => searchReply(url.searchParams));
    return Promise.reject(new Error(`Unexpected mocked request: ${url.pathname}`));
  });
}

function searchRequests() {
  return fetchMock.mock.calls
    .map(([input, options]) => new Request(input, options))
    .filter(request => {
      const url = new URL(request.url);
      return url.origin + url.pathname === searchUrl;
    });
}

async function expectSearch(filters, count = 1) {
  await waitFor(() => expect(searchRequests()).toHaveLength(count));
  const request = searchRequests().at(-1);
  expect(request.method).toBe('GET');
  expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  const expected = { ...filters };
  for (const key of ['startDate', 'endDate']) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(expected[key] ?? '')) {
      const [year, month, day] = expected[key].split('-').map(Number);
      expected[key] = (key === 'startDate'
        ? new Date(year, month - 1, day, 0, 0, 0, 0)
        : new Date(year, month - 1, day, 23, 59, 59, 999)).toISOString();
    }
  }
  expect([...new URL(request.url).searchParams].sort()).toEqual(Object.entries(expected).sort());
}

function changeFilters(filters) {
  for (const [key, value] of Object.entries(filters)) {
    fireEvent.change(main().getByLabelText(fieldLabels[key], { selector: 'input, select' }), { target: { value } });
  }
}

function applyFilters(filters) {
  changeFilters(filters);
  fireEvent.click(main().getByRole('button', { name: /^(search|search events|apply filters)$/i }));
}

function expectFilterValues(filters) {
  for (const [key, value] of Object.entries(filters)) {
    expect(main().getByLabelText(fieldLabels[key], { selector: 'input, select' }).value).toBe(value);
  }
}

function expectUrlFilters(filters) {
  expect(currentUrl().pathname).toBe('/events');
  expect([...currentUrl().searchParams].sort()).toEqual(Object.entries(filters).sort());
}

async function expectResults(records) {
  await waitFor(() => {
    const region = main().getByRole('region', { name: 'Event results' });
    const names = within(region).getAllByRole('article')
      .map(card => within(card).getByRole('heading').textContent.trim());
    expect(names).toEqual(records.map(record => record.name));
  });
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((onResolve, onReject) => { resolve = onResolve; reject = onReject; });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2032-08-14T12:00:00.000Z'));
  sessionStorage.clear();
  saveSession({
    token,
    user: { id: '507f1f77bcf86cd799439099', name: 'Alex Morgan', email: 'alex@example.test', role: 'USER' }
  });
  fetchMock = vi.fn().mockRejectedValue(new Error('Unexpected event search request'));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Event catalog search and filters', () => {
  it.each([
    ['name', { name: 'Monsoon' }, [event]],
    ['venue', { venue: 'Foundry' }, [event]],
    ['category', { category: 'MUSIC' }, [event]],
    ['date range', { startDate: '2032-08-19', endDate: '2032-08-20' }, [event]],
    ['start date only', { startDate: '2032-08-21' }, [film, freeEvent]],
    ['end date only', { endDate: '2032-08-20' }, [event]],
    ['price range', { minPrice: '900', maxPrice: '1500' }, [event]],
    ['minimum price only', { minPrice: '900' }, [event]],
    ['maximum price only', { maxPrice: '700' }, [film, freeEvent]]
  ])('searches by %s using the backend query contract', async (_, filters, matches) => {
    mockEvents(() => response(matches));
    renderCatalog();
    await expectResults(catalog);

    applyFilters(filters);

    await expectSearch(filters);
    await expectResults(matches);
    expectUrlFilters(filters);
  });

  it('combines all filters in one correctly encoded search request', async () => {
    mockEvents();
    renderCatalog();
    await expectResults(catalog);

    applyFilters(combinedFilters);

    await expectSearch(combinedFilters);
    await expectResults([event]);
    expectUrlFilters(combinedFilters);
  });

  it('expands and collapses the advanced panel without sending a search request', async () => {
    mockEvents();
    renderCatalog();
    await expectResults(catalog);
    const toggle = main().getByRole('button', { name: /advanced filters/i });
    const minimum = main().getByLabelText(fieldLabels.minPrice, { selector: 'input' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(minimum).not.toBeVisible();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(minimum).toBeVisible();
    expect(document.getElementById(toggle.getAttribute('aria-controls'))).toContainElement(minimum);
    fireEvent.click(toggle);
    expect(minimum).not.toBeVisible();
    expect(searchRequests()).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows the result count and removes only the selected applied filter', async () => {
    mockEvents();
    renderCatalog();
    await expectResults(catalog);
    applyFilters({ name: 'Monsoon', venue: 'Foundry' });
    await expectSearch({ name: 'Monsoon', venue: 'Foundry' });
    await expectResults([event]);
    expect(main().getByText(/^1 upcoming event matching your filters$/i)).toBeVisible();
    const indicators = within(main().getByRole('list', { name: 'Applied filters' }));
    expect(indicators.getByRole('button', { name: 'Remove event name filter' })).toBeVisible();

    fireEvent.click(indicators.getByRole('button', { name: 'Remove venue filter' }));

    await expectSearch({ name: 'Monsoon' }, 2);
    await expectResults([event]);
    expectUrlFilters({ name: 'Monsoon' });
    expectFilterValues({ name: 'Monsoon', venue: '' });
  });

  it('keeps the applied name when switching a category through compact navigation', async () => {
    mockEvents();
    renderCatalog();
    await expectResults(catalog);
    applyFilters({ name: 'Monsoon' });
    await expectSearch({ name: 'Monsoon' });
    await expectResults([event]);

    const categories = within(main().getByRole('region', { name: /browse by category/i }));
    fireEvent.click(categories.getByRole('link', { name: 'Music' }));

    await expectSearch({ name: 'Monsoon', category: 'MUSIC' }, 2);
    await expectResults([event]);
    expectUrlFilters({ name: 'Monsoon', category: 'MUSIC' });
    expectFilterValues({ name: 'Monsoon', category: 'MUSIC' });
  });

  it('keeps other categories available after loading a filtered URL', async () => {
    mockEvents(params => response(params.get('category') === 'FILM' ? [film, freeEvent] : [event]));
    renderCatalog('/events?category=MUSIC');
    await expectSearch({ category: 'MUSIC' });
    await expectResults([event]);

    const categories = within(main().getByRole('region', { name: /browse by category/i }));
    fireEvent.click(await categories.findByRole('link', { name: 'Film' }));

    await expectSearch({ category: 'FILM' }, 2);
    await expectResults([film, freeEvent]);
    expectUrlFilters({ category: 'FILM' });
  });

  it('trims text, omits empty filters and encodes literal query characters', async () => {
    const matching = { ...event, name: 'Live + Loud (Vol. 2) & Friends' };
    mockEvents(() => response([matching]));
    renderCatalog();
    await expectResults(catalog);

    applyFilters({ name: `  ${matching.name}  `, venue: '   ', minPrice: '' });

    await expectSearch({ name: matching.name });
    await expectResults([matching]);
    expectUrlFilters({ name: matching.name });
  });

  it('preserves zero for both price bounds and displays free search results', async () => {
    mockEvents(() => response([freeEvent]));
    renderCatalog();
    await expectResults(catalog);

    applyFilters({ minPrice: '0', maxPrice: '0' });

    await expectSearch({ minPrice: '0', maxPrice: '0' });
    await expectResults([freeEvent]);
    expect(main().getByText(/^Free$/i)).toBeVisible();
    expectUrlFilters({ minPrice: '0', maxPrice: '0' });
  });

  it('applies a category arriving from Explore through the search API and filter control', async () => {
    mockEvents();
    renderCatalog('/');
    const categories = within(await main().findByRole('region', { name: /category|categories/i }));

    fireEvent.click(categories.getByRole('link', { name: 'Music' }));

    await expectSearch({ category: 'MUSIC' });
    await expectResults([event]);
    expectFilterValues({ category: 'MUSIC' });
    expectUrlFilters({ category: 'MUSIC' });
  });

  it('restores all filter fields and search results from the URL after a refresh', async () => {
    mockEvents();
    const path = `/events?${new URLSearchParams(combinedFilters)}`;
    const view = renderCatalog(path);
    await expectSearch(combinedFilters);
    await expectResults([event]);
    expectFilterValues(combinedFilters);
    const savedUrl = currentUrl().pathname + currentUrl().search;

    view.unmount();
    renderCatalog(savedUrl);

    await expectSearch(combinedFilters, 2);
    await expectResults([event]);
    expectFilterValues(combinedFilters);
    expectUrlFilters(combinedFilters);
  });

  it('preserves explicit timestamp bounds without converting them to whole days', async () => {
    const filters = { startDate: '2032-08-19T12:30:00.000Z', endDate: '2032-08-19T14:00:00.000Z' };
    mockEvents();
    renderCatalog(`/events?${new URLSearchParams(filters)}`);

    await expectSearch(filters);
    await expectResults([event]);
    expectUrlFilters(filters);
  });

  it('restores filters and matching results through browser back and forward navigation', async () => {
    mockEvents(params => response(params.get('name') === 'Courtyard' ? [film, freeEvent] : [event]));
    renderCatalog();
    await expectResults(catalog);
    applyFilters({ name: 'Monsoon' });
    await expectSearch({ name: 'Monsoon' });
    await expectResults([event]);
    applyFilters({ name: 'Courtyard' });
    await expectSearch({ name: 'Courtyard' }, 2);
    await expectResults([film, freeEvent]);

    fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));
    await expectResults([event]);
    expectFilterValues({ name: 'Monsoon' });
    expectUrlFilters({ name: 'Monsoon' });

    fireEvent.click(screen.getByRole('button', { name: 'Browser forward' }));
    await expectResults([film, freeEvent]);
    expectFilterValues({ name: 'Courtyard' });
    expectUrlFilters({ name: 'Courtyard' });
  });

  it.each([
    ['reversed dates', { startDate: '2032-08-22', endDate: '2032-08-19' }],
    ['reversed prices', { minPrice: '1500', maxPrice: '900' }],
    ['a negative minimum price', { minPrice: '-1' }],
    ['a negative maximum price', { maxPrice: '-1' }]
  ])('rejects %s before sending another API request', async (_, filters) => {
    mockEvents();
    renderCatalog();
    await expectResults(catalog);
    const requestCount = fetchMock.mock.calls.length;

    applyFilters(filters);

    expect(await main().findByRole('alert')).toHaveTextContent(/date|price|range|minimum|maximum|negative|zero/i);
    expect(fetchMock).toHaveBeenCalledTimes(requestCount);
    expect(searchRequests()).toHaveLength(0);
    await expectResults(catalog);
  });

  it.each([
    ['an invalid date', { startDate: 'not-a-date' }],
    ['a nonnumeric price', { minPrice: 'free' }],
    ['a nonfinite price', { maxPrice: 'Infinity' }],
    ['a reversed date range', { startDate: '2032-08-22', endDate: '2032-08-19' }],
    ['a reversed price range', { minPrice: '1500', maxPrice: '900' }]
  ])('validates %s restored from the URL without requesting invalid search filters', async (_, filters) => {
    mockEvents();
    renderCatalog(`/events?${new URLSearchParams(filters)}`);

    expect(await main().findByRole('alert')).toHaveTextContent(/valid|date|price|range|number|finite/i);
    expect(searchRequests()).toHaveLength(0);
  });

  it('resets every filter and restores the unfiltered upcoming catalog', async () => {
    mockEvents();
    renderCatalog(`/events?${new URLSearchParams(combinedFilters)}`);
    await expectSearch(combinedFilters);
    await expectResults([event]);

    fireEvent.click(main().getByRole('button', { name: /^(reset|clear)( all)? filters$/i }));

    await expectResults(catalog);
    expectUrlFilters({});
    expectFilterValues(Object.fromEntries(Object.keys(fieldLabels).map(key => [key, ''])));
    expect(fetchMock.mock.calls.some(([input, options]) => new Request(input, options).url === eventsUrl)).toBe(true);
  });

  it('announces loading for a pending search without showing a no-results message', async () => {
    const pending = deferred();
    mockEvents(() => pending.promise);
    renderCatalog();
    try {
      await expectResults(catalog);
      applyFilters({ name: 'Monsoon' });
      await expectSearch({ name: 'Monsoon' });

      expect(main().getByRole('status')).toHaveTextContent(/loading|searching/i);
      expect(main().queryByText(noResults)).not.toBeInTheDocument();
    } finally {
      await act(async () => pending.resolve(response([event])));
    }
    await expectResults([event]);
    expect(main().getByRole('status')).toHaveTextContent(/\d+ upcoming events? matching your filters/i);
  });

  it('shows an empty search result without retaining unrelated catalog cards', async () => {
    mockEvents(() => response([]));
    renderCatalog();
    await expectResults(catalog);

    applyFilters({ name: 'No matching performance' });

    await expectSearch({ name: 'No matching performance' });
    expect(await main().findByText(noResults)).toBeVisible();
    expect(main().queryByRole('article')).not.toBeInTheDocument();
    expect(main().queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['HTTP failure', 'network failure'])('retries the same filters after a search %s', async kind => {
    const searchReply = vi.fn();
    if (kind === 'HTTP failure') {
      searchReply.mockResolvedValueOnce(Response.json({ message: 'Internal server error.' }, { status: 500 }));
    } else {
      searchReply.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    }
    searchReply.mockResolvedValueOnce(response([event]));
    mockEvents(searchReply);
    renderCatalog();
    await expectResults(catalog);

    applyFilters({ name: 'Monsoon', minPrice: '0' });
    await expectSearch({ name: 'Monsoon', minPrice: '0' });
    expect(await main().findByRole('alert')).toHaveTextContent(/could not|unable|error|failed|connection/i);
    expectFilterValues({ name: 'Monsoon', minPrice: '0' });
    expectUrlFilters({ name: 'Monsoon', minPrice: '0' });
    fireEvent.click(main().getByRole('button', { name: /retry|try again/i }));

    await expectSearch({ name: 'Monsoon', minPrice: '0' }, 2);
    await expectResults([event]);
    expect(main().queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each(['success', 'failure'])('ignores an older search %s after newer results have arrived', async outcome => {
    const older = deferred();
    const newer = deferred();
    // Deliberately ignore AbortSignal: stale-result guards must also handle a late response.
    mockEvents(params => params.get('name') === 'Monsoon' ? older.promise : newer.promise);
    renderCatalog();
    try {
      await expectResults(catalog);
      applyFilters({ name: 'Monsoon' });
      await expectSearch({ name: 'Monsoon' });
      applyFilters({ name: 'Courtyard' });
      await expectSearch({ name: 'Courtyard' }, 2);

      await act(async () => newer.resolve(response([film, freeEvent])));
      await expectResults([film, freeEvent]);
      await act(async () => {
        if (outcome === 'success') older.resolve(response([event]));
        else older.reject(new TypeError('Late failure from the superseded search'));
      });

      await expectResults([film, freeEvent]);
      expect(main().queryByRole('heading', { name: event.name })).not.toBeInTheDocument();
      expect(main().queryByRole('alert')).not.toBeInTheDocument();
      expectFilterValues({ name: 'Courtyard' });
      expectUrlFilters({ name: 'Courtyard' });
    } finally {
      await act(async () => {
        older.resolve(response([event]));
        newer.resolve(response([film, freeEvent]));
      });
    }
  });
});
