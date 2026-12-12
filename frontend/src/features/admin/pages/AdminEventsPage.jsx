import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';

import EventPoster from '../../events/components/EventPoster.jsx';
import { eventDate, formatRupees, seatCount } from '../../events/eventFormatting.js';
import { getUpcomingEvents } from '../../events/events.service.js';
import EventActionDialog from '../components/EventActionDialog.jsx';

export default function AdminEventsPage() {
  const location = useLocation();
  const [state, setState] = useState({ status: 'loading', events: [] });
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState('all');
  const [sort, setSort] = useState('date');
  const [action, setAction] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice ?? '');
  useEffect(() => {
    const controller = new AbortController();
    getUpcomingEvents({ signal: controller.signal }).then(events => {
      if (!controller.signal.aborted) setState({ status: 'ready', events });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: 'error', events: [] });
    });
    return () => controller.abort();
  }, [attempt]);

  const categories = [...new Set(state.events.map(event => event.category))].sort();
  const events = useMemo(() => {
    const filtered = state.events.filter(event => {
      const query = search.trim().toLowerCase();
      const matchesSearch = !query || [event.name, event.eventCode, event.venue].some(value => value.toLowerCase().includes(query));
      const matchesCategory = !category || event.category.toLowerCase() === category.toLowerCase();
      const matchesAvailability = availability === 'all' || (availability === 'sold-out' ? event.seatsAvailable === 0 : event.seatsAvailable > 0);
      return matchesSearch && matchesCategory && matchesAvailability;
    });
    return filtered.sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : new Date(a.dateTime) - new Date(b.dateTime));
  }, [state.events, search, category, availability, sort]);

  return <section className="space-y-6" aria-labelledby="manage-events-title">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">Event operations</p><h1 id="manage-events-title" className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Manage Events</h1><p className="mt-2 text-sm text-muted">Review upcoming listings and ticket availability.</p></div><Link to="/admin/events/new" className="button-primary">Create Event</Link></header>
    {notice && <p role="status" className="border border-border bg-surface p-4">{notice}</p>}
    {action && <EventActionDialog event={action.event} action={action.type} onClose={() => setAction(null)} onSuccess={updated => { setState(current => ({ ...current, events: updated ? current.events.map(item => item.id === updated.id ? updated : item) : current.events.filter(item => item.id !== action.event.id) })); setNotice(updated ? 'Seats added successfully.' : 'Event removed from upcoming events.'); setAction(null); setAttempt(value => value + 1); }} onReconcile={() => { setAction(null); setNotice('Event list refreshed. Review the current state before trying another action.'); setState(current => ({ ...current, status: 'loading' })); setAttempt(value => value + 1); }} />}
    {state.status === 'loading' && <p role="status" className="border border-border bg-surface p-5 text-muted">Loading events…</p>}
    {state.status === 'error' && <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-5"><p role="alert">Could not load events.</p><button className="font-semibold text-accent-strong underline" onClick={() => setAttempt(value => value + 1)}>Retry</button></div>}
    {state.status === 'ready' && <>
      <div className="grid gap-3 border border-border bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs font-semibold text-muted">Search events<input className="filter-input mt-1" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name, code or venue" /></label>
        <label className="space-y-1 text-xs font-semibold text-muted">Category<select className="filter-input mt-1" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="space-y-1 text-xs font-semibold text-muted">Availability<select className="filter-input mt-1" value={availability} onChange={event => setAvailability(event.target.value)}><option value="all">All events</option><option value="available">Available</option><option value="sold-out">Sold out</option></select></label>
        <label className="space-y-1 text-xs font-semibold text-muted">Sort by<select className="filter-input mt-1" value={sort} onChange={event => setSort(event.target.value)}><option value="date">Event date</option><option value="name">Event name</option></select></label>
        <div className="flex items-center justify-between text-sm text-muted sm:col-span-2 lg:col-span-4"><p role="status" aria-live="polite">{events.length} of {state.events.length} upcoming events</p><button type="button" onClick={() => { setSearch(''); setCategory(''); setAvailability('all'); setSort('date'); }} className="min-h-10 font-semibold text-accent-strong underline">Reset filters</button></div>
      </div>
      <div className="overflow-x-auto border border-border bg-surface">
        <table className="w-full min-w-[1050px] border-collapse text-left text-sm"><caption className="sr-only">Upcoming event listings and management options</caption><thead className="bg-deep text-xs uppercase tracking-wide text-on-dark"><tr>{['Event', 'Code', 'Category', 'Venue', 'Schedule', 'Price', 'Seats', 'Status', 'Manage'].map(label => <th key={label} scope="col" className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-border">{events.map(event => <tr key={event.id} className="align-middle hover:bg-canvas/70"><td className="px-3 py-3"><div className="flex min-w-48 items-center gap-3"><EventPoster event={event} className="size-12 shrink-0 rounded-sm"/><span className="font-semibold">{event.name}</span></div></td><td className="px-3 py-3 font-mono text-xs">{event.eventCode}</td><td className="px-3 py-3">{event.category}</td><td className="max-w-48 px-3 py-3">{event.venue}</td><td className="px-3 py-3"><time dateTime={event.dateTime}>{eventDate.format(new Date(event.dateTime))}</time></td><td className="px-3 py-3">{formatRupees(event.ticketPrice)}</td><td className="px-3 py-3">{seatCount.format(event.seatsAvailable)}</td><td className="px-3 py-3">{event.seatsAvailable === 0 ? <span className="font-semibold text-danger">Sold out</span> : <span className="font-semibold text-accent-strong">Available</span>}</td><td className="px-3 py-3"><details className="relative"><summary className="min-h-10 cursor-pointer rounded-sm border border-border px-3 py-2 font-semibold">Manage</summary><div className="absolute right-0 z-10 mt-1 w-48 border border-border bg-surface p-1 shadow-lg"><Link className="block px-3 py-2 hover:bg-canvas" to={`/admin/events/${event.id}`}>View Details</Link><Link className="block px-3 py-2 hover:bg-canvas" to={`/admin/events/${event.id}/edit`}>Edit Event</Link><button type="button" className="block w-full px-3 py-2 text-left hover:bg-canvas" onClick={() => setAction({ type: 'seats', event })}>Add Seats</button><button type="button" className="block w-full px-3 py-2 text-left hover:bg-canvas" onClick={() => setAction({ type: 'delete', event })}>Delete Event</button></div></details></td></tr>)}</tbody>
        </table>
        {!events.length && <p className="p-7 text-center text-sm text-muted">No upcoming events match these filters.</p>}
      </div>
    </>}
  </section>;
}
