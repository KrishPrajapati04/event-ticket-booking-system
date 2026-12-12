import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

function fillCreateForm() {
  for (const [label, value] of Object.entries({ 'Event name': 'Blue Hour Live', 'Event code': 'BLUE-001', Category: 'CONCERT', Venue: 'Bengaluru Arena', 'Date and time': '2035-08-19T14:00', 'Ticket price': '1299', 'Available seats': '15' })) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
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
    expect(firstEventRow.getByRole('link', { name: 'Edit Event' })).toHaveAttribute('href', `/admin/events/${events[0].id}/edit`);
    expect(firstEventRow.getByText(/Add Seats · Coming soon/)).toHaveAttribute('aria-disabled', 'true');
  });

  it('loads authoritative event details into the edit form and prevents an unchanged save', async () => {
    fetch.mockResolvedValue(Response.json({ event: events[0] }));
    renderAdmin(`/admin/events/${events[0].id}/edit`);
    expect(await screen.findByDisplayValue('Blue Hour Live')).toBeVisible();
    expect(screen.getByLabelText('Available seats')).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Ticket price'), { target: { value: '-1' } });
    expect(screen.getByText(/non-negative price/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
  });

  it('sends only changed fields when editing an event', async () => {
    fetch.mockResolvedValueOnce(Response.json({ event: events[0] }))
      .mockResolvedValueOnce(Response.json({ event: { ...events[0], name: 'New name' } }))
      .mockResolvedValue(Response.json({ event: { ...events[0], name: 'New name' } }));
    renderAdmin(`/admin/events/${events[0].id}/edit`);
    fireEvent.change(await screen.findByLabelText('Event name'), { target: { value: 'New name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Event saved successfully.')).toBeVisible();
    expect(fetch.mock.calls[1][1].method).toBe('PUT');
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ name: 'New name' });
  });

  it('uses direct decimal price entry and submits fractional prices as numbers', async () => {
    const fractionalEvent = { ...events[0], ticketPrice: 1299.25 };
    fetch.mockResolvedValueOnce(Response.json({ event: fractionalEvent }))
      .mockImplementation(() => Promise.resolve(Response.json({ event: { ...fractionalEvent, ticketPrice: 1200.5 } })));
    renderAdmin(`/admin/events/${events[0].id}/edit`);
    const price = await screen.findByLabelText('Ticket price');
    expect(price).toHaveAttribute('type', 'text');
    expect(price).toHaveAttribute('inputmode', 'decimal');
    expect(price).toHaveValue('1299.25');
    fireEvent.wheel(price, { deltaY: -100 });
    fireEvent.keyDown(price, { key: 'ArrowUp' });
    expect(price).toHaveValue('1299.25');
    fireEvent.change(price, { target: { value: '1200.555' } });
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeDisabled();
    fireEvent.change(price, { target: { value: '1200.50' } });
    fireEvent.blur(price);
    expect(price).toHaveValue('1200.5');
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Event saved successfully.')).toBeVisible();
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ ticketPrice: 1200.5 });
  });

  it('formats a whole-number price in the create form without decimal zeroes', () => {
    renderAdmin('/admin/events/new');
    const price = screen.getByLabelText('Ticket price');
    expect(price).toHaveAttribute('inputmode', 'decimal');
    fireEvent.change(price, { target: { value: '100.00' } });
    fireEvent.blur(price);
    expect(price).toHaveValue('100');
  });

  it('creates an event once and reloads management data after success', async () => {
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    fetch.mockImplementation((url, options) => {
      if (options.method === 'POST') return pending;
      if (url.endsWith(`/events/${events[0].id}`)) return Promise.resolve(Response.json({ event: events[0] }));
      return Promise.resolve(Response.json({ events: [events[0]] }));
    });
    renderAdmin('/admin/events/new');
    expect(screen.getByRole('button', { name: 'Create Event' })).toBeDisabled();
    fillCreateForm();
    const button = screen.getByRole('button', { name: 'Create Event' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ ...events[0], id: undefined, dateTime: new Date('2035-08-19T14:00').toISOString() });
    finish(Response.json({ event: events[0] }, { status: 201 }));
    expect(await screen.findByText('Event saved successfully.')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Back to Manage Events' }));
    expect(await screen.findByRole('row', { name: /Blue Hour Live/ })).toBeVisible();
    expect(fetch.mock.calls.some(([url]) => url.endsWith('/events'))).toBe(true);
  });

  it('opens event details directly and fetches the requested ID', async () => {
    fetch.mockResolvedValue(Response.json({ event: events[0] }));
    renderAdmin(`/admin/events/${events[0].id}`);
    expect(await screen.findByRole('heading', { name: 'Blue Hour Live' })).toBeVisible();
    expect(screen.getByText('Code: BLUE-001')).toBeVisible();
    expect(fetch.mock.calls[0][0]).toContain(`/events/${events[0].id}`);
  });

  it('reports a duplicate event code without resubmitting', async () => {
    fetch.mockResolvedValue(Response.json({ message: 'Event code already exists' }, { status: 409 }));
    renderAdmin('/admin/events/new');
    fillCreateForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('An event with this code already exists.');
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  });
});
