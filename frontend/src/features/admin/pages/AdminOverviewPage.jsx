import { CalendarDays, Ticket, Users } from 'lucide-react';
import { createElement, useEffect, useState } from 'react';
import { Link } from 'react-router';

import EventPoster from '../../events/components/EventPoster.jsx';
import { eventDate, formatRupees, seatCount } from '../../events/eventFormatting.js';
import { getUpcomingEvents } from '../../events/events.service.js';

export default function AdminOverviewPage() {
  const [state, setState] = useState({ status: 'loading', events: [] });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getUpcomingEvents({ signal: controller.signal }).then(events => {
      if (!controller.signal.aborted) setState({ status: 'ready', events });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: 'error', events: [] });
    });
    return () => controller.abort();
  }, [attempt]);

  const events = state.events;
  const stats = [
    { label: 'Upcoming events', value: seatCount.format(events.length), icon: CalendarDays },
    { label: 'Available seats', value: seatCount.format(events.reduce((total, event) => total + event.seatsAvailable, 0)), icon: Ticket },
    { label: 'Sold out', value: seatCount.format(events.filter(event => event.seatsAvailable === 0).length), icon: Users }
  ];

  return <section className="space-y-7" aria-labelledby="admin-overview-title">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">Event operations</p><h1 id="admin-overview-title" className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Overview</h1><p className="mt-2 text-sm text-muted">A live view of upcoming events and available inventory.</p></div>
      <Link to="/admin/events/new" className="button-primary">Create Event</Link>
    </header>
    {state.status === 'loading' && <p role="status" className="border border-border bg-surface p-5 text-muted">Loading upcoming event data…</p>}
    {state.status === 'error' && <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-5"><p role="alert">Could not load upcoming events.</p><button className="font-semibold text-accent-strong underline" onClick={() => setAttempt(value => value + 1)}>Retry</button></div>}
    {state.status === 'ready' && <>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">Upcoming events only</p>
      <div className="grid gap-3 sm:grid-cols-3">{stats.map(({ label, value, icon: Icon }) => <article key={label} className="flex items-center gap-4 border border-border bg-surface p-4 sm:p-5"><span className="grid size-11 shrink-0 place-items-center bg-deep text-on-dark">{createElement(Icon, { size: 20, 'aria-hidden': true })}</span><div><p className="text-sm text-muted">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></div></article>)}</div>
      <section aria-labelledby="admin-upcoming-title" className="border border-border bg-surface">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5"><div><h2 id="admin-upcoming-title" className="font-display text-xl font-bold">Coming up</h2><p className="mt-1 text-sm text-muted">{events.length} upcoming {events.length === 1 ? 'event' : 'events'}</p></div><Link to="/admin/events" className="text-sm font-semibold text-accent-strong hover:underline">Manage events</Link></header>
        {events.length ? <ul className="divide-y divide-border">{events.slice(0, 5).map(event => <li key={event.id} className="flex items-center gap-3 p-4 sm:gap-4"><EventPoster event={event} className="size-14 shrink-0 rounded-sm"/><div className="min-w-0 flex-1"><p className="truncate font-semibold">{event.name}</p><p className="mt-1 truncate text-sm text-muted">{eventDate.format(new Date(event.dateTime))} · {event.venue}</p></div><p className="hidden text-sm font-medium sm:block">{formatRupees(event.ticketPrice)}</p><p className="whitespace-nowrap text-sm text-muted">{seatCount.format(event.seatsAvailable)} seats</p></li>)}</ul> : <p className="p-6 text-sm text-muted">No upcoming events are available.</p>}
      </section>
    </>}
  </section>;
}
