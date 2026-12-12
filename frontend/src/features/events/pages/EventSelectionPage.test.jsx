import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../../app/App.jsx';
import { saveSession } from '../../../lib/auth/session.js';

const event = {
  id: '507f1f77bcf86cd799439011',
  name: 'Monsoon Brass Live',
  category: 'MUSIC',
  venue: 'Foundry Hall, Bengaluru',
  dateTime: '2032-08-19T14:00:00.000Z',
  ticketPrice: 1299.5,
  seatsAvailable: 7
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2032-08-14T12:00:00.000Z'));
  sessionStorage.clear();
  saveSession({
    token: 'test-only-selection-token',
    user: { id: '507f1f77bcf86cd799439099', name: 'Alex Morgan', email: 'alex@example.test', role: 'USER' }
  });
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unexpected selection request')));
});

afterEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderSelection({ booking = false, selectedEvent = event } = {}) {
  render(
    <MemoryRouter initialEntries={[{
      pathname: `/events/${event.id}${booking ? '/book' : ''}`,
      state: selectedEvent ? { event: selectedEvent } : null
    }]}>
      <App />
    </MemoryRouter>
  );
}

describe('Event selection before ticket booking is available', () => {
  it('carries the selected event into booking without sending a reservation request', () => {
    renderSelection();
    const main = within(screen.getByRole('main'));
    expect(main.getByRole('heading', { name: event.name })).toBeVisible();

    fireEvent.click(main.getByRole('link', { name: 'Book tickets' }));

    expect(main.getByRole('heading', { level: 1, name: 'Book tickets' })).toBeVisible();
    expect(main.getByRole('heading', { name: event.name })).toBeVisible();
    expect(main.getByText(event.venue)).toBeVisible();
    expect(main.getByRole('status')).toHaveTextContent('No seats have been reserved.');
    expect(main.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([false, true])('offers a catalog link when a direct route has no selected event (booking: %s)', booking => {
    renderSelection({ booking, selectedEvent: null });

    const main = within(screen.getByRole('main'));
    expect(main.getByRole('status')).toHaveTextContent('Choose an event from the catalog');
    expect(main.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/events');
    expect(main.queryByRole('article')).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});
