import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../app/App.jsx';
import { saveSession } from '../../lib/auth/session.js';

const events = [
  { id: '507f1f77bcf86cd799439011', eventCode: 'BLUE-001', name: 'Blue Hour Live', category: 'CONCERT', venue: 'Bengaluru Arena', dateTime: '2035-08-19T14:00:00.000Z', ticketPrice: 1299, seatsAvailable: 15 },
  { id: '507f1f77bcf86cd799439012', eventCode: 'LAST-LOCAL', name: 'The Last Local', category: 'THEATRE', venue: 'Mumbai Hall', dateTime: '2035-09-19T14:00:00.000Z', ticketPrice: 0, seatsAvailable: 0 }
];

function renderAdmin(path) {
  saveSession({ token: 'admin-ui-test-token', user: { id: '507f1f77bcf86cd799439090', name: 'Asha Admin', email: 'asha@example.com', role: 'ADMIN' } });
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ events })));
});

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('Eventra admin workspace', () => {
  it('shows upcoming event count, available seat count and sold-out count from API data', async () => {
    renderAdmin('/admin');
    expect(await screen.findByText('Blue Hour Live')).toBeVisible();
    const main = within(document.querySelector('.admin-workspace main'));
    expect(main.getByText('Upcoming events').nextElementSibling).toHaveTextContent('2');
    expect(main.getByText('Available seats').nextElementSibling).toHaveTextContent('15');
    expect(main.getByText('Sold out').nextElementSibling).toHaveTextContent('1');
    expect(main.getByText('Upcoming events only')).toBeVisible();
  });

  it('filters management events by search, category and availability and resets them', async () => {
    renderAdmin('/admin/events');
    expect(await screen.findByRole('table', { name: /upcoming event listings/i })).toBeVisible();
    const main = within(document.querySelector('.admin-workspace main'));
    fireEvent.change(main.getByRole('textbox', { name: 'Search events' }), { target: { value: 'Last Local' } });
    expect(main.getByText('The Last Local')).toBeVisible();
    expect(main.queryByText('Blue Hour Live')).not.toBeInTheDocument();
    fireEvent.change(main.getByRole('combobox', { name: 'Availability' }), { target: { value: 'available' } });
    expect(main.getByText('0 of 2 upcoming events')).toBeVisible();
    fireEvent.click(main.getByRole('button', { name: 'Reset filters' }));
    expect(main.getByText('2 of 2 upcoming events')).toBeVisible();
    expect(main.getByText('Blue Hour Live')).toBeVisible();
  });

  it('provides management navigation and keeps unfinished event actions unavailable', async () => {
    renderAdmin('/admin/events');
    expect(await screen.findByRole('table')).toBeVisible();
    const nav = within(screen.getByRole('navigation', { name: 'Admin navigation' }));
    expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/admin');
    expect(nav.getByRole('link', { name: 'Create Event' })).toHaveAttribute('href', '/admin/events/new');
    expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
    const firstEventRow = within(screen.getByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(firstEventRow.getByText('Manage'));
    expect(firstEventRow.getByRole('link', { name: 'View Details' })).toBeVisible();
    expect(firstEventRow.getByText(/Edit Event · Coming soon/)).toHaveAttribute('aria-disabled', 'true');
  });
});
