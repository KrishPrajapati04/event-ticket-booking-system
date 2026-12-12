import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import EventCard from './EventCard.jsx';

const event = {
  id: '507f1f77bcf86cd799439011',
  name: 'Blue Hour Live',
  category: 'CONCERT',
  venue: 'Foundry Hall, Bengaluru',
  dateTime: '2032-08-19T14:00:00.000Z',
  ticketPrice: 1500,
  seatsAvailable: 1
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2032-08-14T12:00:00.000Z'));
});

afterEach(() => vi.useRealTimers());

describe('Reusable event cards', () => {
  it.each([
    [1500, '₹1,500'],
    [1500.5, '₹1,500.50'],
    [1500.75, '₹1,500.75'],
    [0, 'Free']
  ])('formats a ticket price of %s with appropriate INR decimals', (ticketPrice, label) => {
    render(<MemoryRouter><EventCard event={{ ...event, ticketPrice }} /></MemoryRouter>);

    expect(screen.getByText(label, { exact: true })).toBeVisible();
    expect(screen.getByText(/1 seat available/)).toBeVisible();
  });

  it('offers the same booking destination on the featured card', () => {
    render(<MemoryRouter><EventCard event={event} featured /></MemoryRouter>);

    const featured = within(screen.getByRole('article'));
    expect(featured.getByRole('link', { name: 'Book tickets' })).toHaveAttribute('href', `/events/${event.id}/book`);
    expect(featured.getByRole('link', { name: event.name })).toHaveAttribute('href', `/events/${event.id}`);
    expect(featured.getByText('Concerts')).toBeVisible();
  });

  it('disables booking when the start time passes while the card remains open', () => {
    vi.setSystemTime(new Date(event.dateTime).getTime() - 1000);
    render(<MemoryRouter><EventCard event={event} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Book tickets' })).toBeVisible();

    act(() => vi.advanceTimersByTime(1000));

    expect(screen.queryByRole('link', { name: 'Book tickets' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled();
  });
});
