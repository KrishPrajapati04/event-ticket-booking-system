import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../app/App.jsx';
import { saveSession } from '../../lib/auth/session.js';
import { eventDate } from '../events/eventFormatting.js';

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
  vi.stubGlobal('fetch', vi.fn().mockImplementation(url => Promise.resolve(Response.json(url.endsWith(`/events/${events[0].id}`) ? { event: events[0] } : { events }))));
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
    expect(main.getByText('Sold-out events').nextElementSibling).toHaveTextContent('1');
    expect(main.getByText('Manage your upcoming events and ticket inventory.')).toBeVisible();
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
    expect(nav.getByRole('link', { name: 'Create event' })).toHaveAttribute('href', '/admin/events/new');
    expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
    const firstEventRow = within(screen.getByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(firstEventRow.getByText('Manage'));
    expect(screen.getByRole('link', { name: 'View details' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Edit event' })).toHaveAttribute('href', `/admin/events/${events[0].id}/edit`);
    expect(screen.getByRole('button', { name: 'Add seats' })).toBeVisible();
  });

  it('closes the floating menu with Escape and restores focus to its trigger', async () => {
    renderAdmin('/admin/events');
    const row = within(await screen.findByRole('row', { name: /Blue Hour Live/ }));
    const trigger = row.getByRole('button', { name: 'Manage' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const link = screen.getByRole('link', { name: 'View details' });
    const menu = link.parentElement;
    expect(link).toHaveFocus();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: 'View details' })).not.toBeInTheDocument();
    expect(menu).toHaveAttribute('inert');
    expect(menu).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByRole('link', { name: 'View details' })).toBeVisible();
    await new Promise(resolve => setTimeout(resolve, 180));
    expect(screen.getByRole('link', { name: 'View details' })).toBeVisible();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    await waitFor(() => expect(menu).not.toBeInTheDocument());
  });

  it('adds seats once, validates the quantity and refreshes the event list', async () => {
    let complete;
    const pending = new Promise(resolve => { complete = resolve; });
    let latest = events;
    fetch.mockImplementation((url, options) => {
      if (options.method === 'POST') return pending;
      if (url.endsWith(`/events/${events[0].id}`)) return Promise.resolve(Response.json({ event: latest[0] }));
      return Promise.resolve(Response.json({ events: latest }));
    });
    renderAdmin('/admin/events');
    const row = within(await screen.findByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(row.getByText('Manage'));
    fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Add seats' }));
    const input = await dialog.findByLabelText('Additional Seats');
    const confirm = dialog.getByRole('button', { name: /^(Add seats|Add [0-9,]+ seats?)$/i });
    for (const value of ['0', '-1', '1.5', '9007199254740992']) {
      fireEvent.change(input, { target: { value } });
      expect(confirm).toBeDisabled();
    }
    fireEvent.change(input, { target: { value: '3' } });
    expect(dialog.getByText('Estimated availability: 18 seats')).toBeVisible();
    fireEvent.click(confirm); fireEvent.click(confirm);
    expect(fetch.mock.calls.filter(([, options]) => options.method === 'POST')).toHaveLength(1);
    expect(JSON.parse(fetch.mock.calls.at(-1)[1].body)).toEqual({ seats: 3 });
    latest = [{ ...events[0], seatsAvailable: 18 }, events[1]];
    complete(Response.json({ event: latest[0] }));
    expect(await screen.findByText('Seats added successfully.')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('row', { name: /Blue Hour Live/ })).toHaveTextContent('18'));
  });

  it('keeps an event visible after a deletion conflict and removes it after confirmed success', async () => {
    let latest = events;
    let conflict = true;
    fetch.mockImplementation((url, options) => {
      if (options.method === 'DELETE') {
        if (conflict) return Promise.resolve(Response.json({ message: 'Confirmed bookings exist' }, { status: 409 }));
        latest = [events[1]];
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (url.endsWith(`/events/${events[0].id}`)) return Promise.resolve(Response.json({ event: events[0] }));
      return Promise.resolve(Response.json({ events: latest }));
    });
    renderAdmin('/admin/events');
    const row = within(await screen.findByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(row.getByText('Manage')); fireEvent.click(screen.getByRole('button', { name: 'Delete event' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Delete event?' }));
    expect(dialog.getByText('Blue Hour Live')).toBeVisible();
    await dialog.findByText(/Current availability: 15 seats/);
    fireEvent.click(dialog.getByRole('button', { name: 'Delete event' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('confirmed bookings');
    expect(screen.getByRole('row', { name: /Blue Hour Live/ })).toBeVisible();
    conflict = false;
    fireEvent.click(dialog.getByRole('button', { name: 'Delete event' }));
    await waitFor(() => expect(screen.queryByRole('row', { name: /Blue Hour Live/ })).not.toBeInTheDocument());
    expect(screen.getByText('Event removed from upcoming events.')).toBeVisible();
  });

  it('requires reconciliation after an uncertain seat mutation', async () => {
    fetch.mockImplementation((url, options) => options.method === 'POST' ? Promise.reject(new TypeError('network')) : Promise.resolve(Response.json(url.endsWith(`/events/${events[0].id}`) ? { event: events[0] } : { events })));
    renderAdmin('/admin/events');
    const row = within(await screen.findByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(row.getByText('Manage')); fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Add seats' }));
    fireEvent.change(await dialog.findByLabelText('Additional Seats'), { target: { value: '2' } });
    fireEvent.click(dialog.getByRole('button', { name: /^(Add seats|Add [0-9,]+ seats?)$/i }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('uncertain');
    expect(dialog.getByRole('button', { name: /^(Add seats|Add [0-9,]+ seats?)$/i })).toBeDisabled();
    fireEvent.click(dialog.getByRole('button', { name: 'Refresh event list' }));
    expect(await screen.findByRole('row', { name: /Blue Hour Live/ })).toBeVisible();
    expect(fetch.mock.calls.filter(([, options]) => options.method === 'POST')).toHaveLength(1);
  });

  it('prevents duplicate deletion while waiting and reports authorization failures', async () => {
    let complete;
    fetch.mockImplementation((url, options) => options.method === 'DELETE'
      ? new Promise(resolve => { complete = resolve; }) : Promise.resolve(Response.json(url.endsWith(`/events/${events[0].id}`) ? { event: events[0] } : { events })));
    renderAdmin('/admin/events');
    const row = within(await screen.findByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(row.getByText('Manage')); fireEvent.click(screen.getByRole('button', { name: 'Delete event' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Delete event?' }));
    await dialog.findByText(/Current availability: 15 seats/);
    const button = dialog.getByRole('button', { name: 'Delete event' });
    fireEvent.click(button); fireEvent.click(button);
    expect(fetch.mock.calls.filter(([, options]) => options.method === 'DELETE')).toHaveLength(1);
    complete(Response.json({ message: 'Forbidden' }, { status: 403 }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('not authorized');
    expect(screen.getByRole('row', { name: /Blue Hour Live/ })).toBeVisible();
  });

  it.each(['Add seats', 'Delete event'])('closes %s without sending a mutation', async action => {
    renderAdmin('/admin/events');
    const row = within(await screen.findByRole('row', { name: /Blue Hour Live/ }));
    fireEvent.click(row.getByText('Manage'));
    fireEvent.click(screen.getByRole('button', { name: action }));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText('Event code: BLUE-001')).toBeVisible();
    if (action === 'Add seats') fireEvent.change(await dialog.findByLabelText('Additional Seats'), { target: { value: '3' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fetch.mock.calls.every(([, options]) => !options.method || options.method === 'GET')).toBe(true);
    expect(screen.getByRole('row', { name: /Blue Hour Live/ })).toHaveTextContent('15');
  });

  it('loads authoritative event details into the edit form and prevents an unchanged save', async () => {
    fetch.mockResolvedValue(Response.json({ event: events[0] }));
    renderAdmin(`/admin/events/${events[0].id}/edit`);
    expect(await screen.findByDisplayValue('Blue Hour Live')).toBeVisible();
    expect(screen.getByLabelText('Available seats')).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Ticket price'), { target: { value: '-1' } });
    expect(screen.getByText(/non-negative price/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('shows the original and updated schedule only while the saved schedule has changed', async () => {
    fetch.mockResolvedValue(Response.json({ event: events[0] }));
    renderAdmin(`/admin/events/${events[0].id}/edit`);
    const schedule = await screen.findByLabelText('Date and time');
    const original = schedule.value;
    fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'Another name' } });
    expect(screen.queryByText('Schedule change')).not.toBeInTheDocument();
    const updated = '2035-09-20T18:30';
    fireEvent.change(schedule, { target: { value: updated } });
    const warning = screen.getByRole('status');
    expect(warning).toHaveTextContent(`Original: ${eventDate.format(new Date(original))}`);
    expect(warning).toHaveTextContent(`Updated: ${eventDate.format(new Date(updated))}`);
    expect(warning).toHaveTextContent('may affect customers with existing bookings');
    fireEvent.change(schedule, { target: { value: '' } });
    expect(warning).toHaveTextContent('Enter a valid date and time');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    fireEvent.change(schedule, { target: { value: original } });
    expect(screen.queryByText('Schedule change')).not.toBeInTheDocument();
  });

  it('does not show a schedule change warning when creating an event', () => {
    renderAdmin('/admin/events/new');
    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2035-09-20T18:30' } });
    expect(screen.queryByText('Schedule change')).not.toBeInTheDocument();
  });

  it('sends only changed fields when editing an event', async () => {
    fetch.mockResolvedValueOnce(Response.json({ event: events[0] }))
      .mockResolvedValueOnce(Response.json({ event: { ...events[0], name: 'New name' } }))
      .mockResolvedValue(Response.json({ event: { ...events[0], name: 'New name' } }));
    renderAdmin(`/admin/events/${events[0].id}/edit`);
    fireEvent.change(await screen.findByLabelText('Event name'), { target: { value: 'New name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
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
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    fireEvent.change(price, { target: { value: '1200.50' } });
    fireEvent.blur(price);
    expect(price).toHaveValue('1200.5');
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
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
    expect(screen.getByRole('button', { name: 'Create event' })).toBeDisabled();
    fillCreateForm();
    const button = screen.getByRole('button', { name: 'Create event' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ ...events[0], id: undefined, dateTime: new Date('2035-08-19T14:00').toISOString() });
    finish(Response.json({ event: events[0] }, { status: 201 }));
    expect(await screen.findByText('Event saved successfully.')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'Back to manage events' }));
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

  it('revalidates inventory in the details action and uses the confirmed server response', async () => {
    let current = { ...events[0], seatsAvailable: 12 };
    fetch.mockImplementation((url, options) => {
      if (options.method === 'POST') { current = { ...current, seatsAvailable: 16 }; }
      return Promise.resolve(Response.json({ event: current }));
    });
    renderAdmin(`/admin/events/${events[0].id}`);
    await screen.findByRole('heading', { name: 'Blue Hour Live' });
    current = { ...current, seatsAvailable: 11 };
    fireEvent.click(screen.getByRole('button', { name: 'Add seats' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Add seats' }));
    expect(await dialog.findByText(/Current availability: 11 seats/)).toBeVisible();
    fireEvent.change(dialog.getByLabelText('Additional Seats'), { target: { value: '4' } });
    expect(dialog.getByText('Estimated availability: 15 seats')).toBeVisible();
    fireEvent.click(dialog.getByRole('button', { name: /^(Add seats|Add [0-9,]+ seats?)$/i }));
    expect(await screen.findByText('Seats added successfully.')).toBeVisible();
    expect(await screen.findByText(/16 seats available/)).toBeVisible();
  });

  it('reports a duplicate event code without resubmitting', async () => {
    fetch.mockResolvedValue(Response.json({ message: 'Event code already exists' }, { status: 409 }));
    renderAdmin('/admin/events/new');
    fillCreateForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('An event with this code already exists.');
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  });
});
