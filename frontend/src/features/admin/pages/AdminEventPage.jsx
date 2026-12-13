import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';

import { Armchair, ArrowLeft, CalendarDays, MapPin, Ticket } from 'lucide-react';
import { getEventCategory } from '../../events/eventCategories.js';
import EventPoster from '../../events/components/EventPoster.jsx';
import { availabilityTone, eventDate, eventPrice } from '../../events/eventFormatting.js';
import { getEventById, saveEvent } from '../../events/events.service.js';
import EventActionDialog from '../components/EventActionDialog.jsx';

const empty = { name: '', eventCode: '', category: '', venue: '', dateTime: '', ticketPrice: '', seatsAvailable: '', imageUrl: '' };
const labels = { name: 'Event name', eventCode: 'Event code', category: 'Category', venue: 'Venue', dateTime: 'Date and time', ticketPrice: 'Ticket price', seatsAvailable: 'Available seats', imageUrl: 'Poster URL' };
function localDate(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function fields(event) {
  return { ...empty, ...Object.fromEntries(Object.keys(empty).map(key => [key, event[key] ?? ''])), dateTime: localDate(event.dateTime), ticketPrice: String(event.ticketPrice), seatsAvailable: String(event.seatsAvailable) };
}
function validate(form, edit) {
  const errors = {};
  for (const key of ['name', 'eventCode', 'category', 'venue']) if (!form[key].trim()) errors[key] = `${labels[key]} is required.`;
  if (!form.dateTime || Number.isNaN(new Date(form.dateTime).getTime())) errors.dateTime = 'Enter a valid date and time.';
  if (form.ticketPrice === '' || !Number.isFinite(Number(form.ticketPrice)) || Number(form.ticketPrice) < 0 || !/^\d+(\.\d{1,2})?$/.test(form.ticketPrice)) errors.ticketPrice = 'Enter a non-negative price with at most two decimal places.';
  if (!edit && (form.seatsAvailable === '' || !Number.isSafeInteger(Number(form.seatsAvailable)) || Number(form.seatsAvailable) < 0)) errors.seatsAvailable = 'Enter a non-negative whole number of seats.';
  if (form.imageUrl) { try { if (!['http:', 'https:'].includes(new URL(form.imageUrl).protocol)) throw new Error(); } catch { errors.imageUrl = 'Enter a valid HTTP or HTTPS URL.'; } }
  return errors;
}

export default function AdminEventPage({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const [event, setEvent] = useState(null);
  const [status, setStatus] = useState(mode === 'create' ? 'ready' : 'loading');
  const [form, setForm] = useState(empty);
  const [initial, setInitial] = useState(empty);
  const [message, setMessage] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const [action, setAction] = useState(null);
  const [actionNotice, setActionNotice] = useState('');
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);
  const submitting = useRef(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const errors = useMemo(() => validate(form, mode === 'edit'), [form, mode]);
  useEffect(() => {
    if (mode === 'create') return;
    const controller = new AbortController();
    getEventById(id, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) { setEvent(data); setForm(fields(data)); setInitial(fields(data)); setStatus('ready'); }
    }).catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [id, mode, attempt]);
  useEffect(() => {
    if (!dirty || mode === 'details') return;
    const warn = e => { e.preventDefault(); e.returnValue = ''; };
    const warnLink = e => {
      const link = e.target.closest('a[href]');
      if (link && !window.confirm('Discard your unsaved changes?')) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', warnLink, true);
    return () => { window.removeEventListener('beforeunload', warn); document.removeEventListener('click', warnLink, true); };
  }, [dirty, mode]);
  function discard() {
    if (!dirty || window.confirm('Discard your unsaved changes?')) navigate('/admin/events');
  }
  async function submit(e) {
    e.preventDefault();
    setAttempted(true);
    if (submitting.current || uncertain || Object.keys(errors).length || (mode === 'edit' && !dirty)) return;
    submitting.current = true; setStatus('saving'); setMessage('');
    const data = { ...form, dateTime: new Date(form.dateTime).toISOString(), ticketPrice: Number(form.ticketPrice), seatsAvailable: Number(form.seatsAvailable) };
    if (mode === 'edit') {
      delete data.seatsAvailable;
      for (const key of Object.keys(data)) if (form[key] === initial[key]) delete data[key];
      if ('imageUrl' in data && !data.imageUrl) data.imageUrl = null;
    } else if (!data.imageUrl) delete data.imageUrl;
    try {
      const saved = await saveEvent(id, data);
      navigate(`/admin/events/${saved.id}`, { replace: true, state: { saved: true } });
    } catch (error) {
      setUncertain(Boolean(error.uncertain));
      setMessage(error.uncertain ? 'The result is uncertain. Check Manage Events before attempting another save.' : error.status === 409 ? 'An event with this code already exists.' : error.message);
      setStatus('ready');
    } finally { submitting.current = false; }
  }
  if (status === 'loading') return <p role="status">Loading event details…</p>;
  if (status === 'error') return <section><p role="alert">Unable to load this event. It may be unavailable.</p><button onClick={() => { setStatus('loading'); setAttempt(n => n + 1); }}>Retry</button> <Link to="/admin/events">Back to Manage Events</Link></section>;
  if (mode === 'details') {
    const facts = [
      ['Venue', event.venue, MapPin],
      ['Schedule', eventDate.format(new Date(event.dateTime)), CalendarDays],
      ['Ticket price', eventPrice(event.ticketPrice), Ticket],
      ['Availability', event.seatsAvailable + ' seats available', Armchair]
    ];
    return <section className="space-y-4">
      <Link to="/admin/events" className="inline-flex items-center gap-2 text-sm font-semibold text-accent-strong hover:underline"><ArrowLeft size={16} />Back to manage events</Link>
      {(actionNotice || location.state?.saved) && <p role="status">{actionNotice || 'Event saved successfully.'}</p>}
      <article className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
        <header className="space-y-2 border-b border-border p-5 sm:p-6">
          <div className="flex flex-wrap gap-3 text-sm font-semibold"><span className="text-accent-strong">{getEventCategory(event.category).label}</span><span className={availabilityTone(event.seatsAvailable)}>{event.seatsAvailable ? 'Available' : 'Sold out'}</span></div>
          <h1 className="break-words font-display text-3xl font-bold">{event.name}</h1>
          <p className="font-mono text-xs text-muted">Code: {event.eventCode}</p>
        </header>
        <div className="grid items-center gap-5 p-5 sm:p-6 md:grid-cols-2">
          <EventPoster event={event} className="aspect-video rounded-lg" />
          <dl className="grid gap-4 sm:grid-cols-2">{facts.map(([label, value, icon]) => <div key={label}><dt className="flex items-center gap-2 text-sm text-muted">{createElement(icon, { size: 16, 'aria-hidden': true })}{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}</dl>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-border px-5 py-4">
          <Link className="button-primary" to={`/admin/events/${id}/edit`}>Edit event</Link>
          <button className="button-secondary" onClick={() => setAction('seats')}>Add seats</button>
          <button className="button-secondary text-danger sm:ml-auto" onClick={() => setAction('delete')}>Delete event</button>
        </div>
      </article>
      {action && <EventActionDialog event={event} action={action} onClose={() => setAction(null)} onSuccess={updated => { setAction(null); if (!updated) navigate('/admin/events', { replace: true, state: { notice: 'Event removed from upcoming events.' } }); else { setEvent(updated); setActionNotice('Seats added successfully.'); setAttempt(n => n + 1); } }} onReconcile={() => { setAction(null); setActionNotice('Review the refreshed event details before taking further action.'); setStatus('loading'); setAttempt(n => n + 1); }} />}
    </section>;
  }
  const input = key => {
    const error = (attempted || touched[key]) && errors[key];
    return <div key={key} className="block space-y-1 text-sm font-semibold"><label htmlFor={key}>{labels[key]}</label><div className={key === 'ticketPrice' ? 'relative' : undefined}>{key === 'ticketPrice' && <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">₹</span>}<input id={key} className={`filter-input mt-1 ${key === 'ticketPrice' ? 'pl-8' : ''}`} type={key === 'dateTime' ? 'datetime-local' : key === 'seatsAvailable' ? 'number' : 'text'} inputMode={key === 'ticketPrice' ? 'decimal' : undefined} placeholder={{ eventCode: 'e.g. LIVE-01', imageUrl: 'https://…', ...(mode === 'create' ? { name: 'e.g. Indie Music Night', category: 'e.g. Concert', venue: 'e.g. Phoenix Marketcity, Bengaluru' } : {}) }[key]} value={form[key]} readOnly={key === 'seatsAvailable' && mode === 'edit'} onChange={e => { setTouched({ ...touched, [key]: true }); setForm({ ...form, [key]: e.target.value }); }} onBlur={() => { setTouched({ ...touched, [key]: true }); if (key === 'ticketPrice' && !errors.ticketPrice) setForm(current => ({ ...current, ticketPrice: current.ticketPrice.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') })); }} aria-invalid={Boolean(error)} aria-describedby={error ? `${key}-error` : undefined} /></div>{error && <span id={`${key}-error`} className="block text-danger">{errors[key]}</span>}</div>;
  };
  return <section className="max-w-4xl space-y-4"><h1 className="font-display text-3xl font-bold">{mode === 'edit' ? 'Edit event' : 'Create event'}</h1><form onSubmit={submit} className="event-editor space-y-4" noValidate>
    <fieldset className="grid gap-4 border border-border bg-surface p-5 sm:grid-cols-2"><legend className="font-bold">General information</legend>{['name', 'eventCode', 'category', 'venue'].map(input)}</fieldset>
    <fieldset className="space-y-4 border border-border bg-surface p-5"><legend className="font-bold">Schedule</legend>{input('dateTime')}{mode === 'edit' && form.dateTime !== initial.dateTime && <div role="status" className="space-y-1 border-l-4 border-warning bg-canvas p-4 text-sm"><p className="font-semibold">Schedule change</p><p>Original: {eventDate.format(new Date(initial.dateTime))}</p><p>Updated: {errors.dateTime ? 'Enter a valid date and time.' : eventDate.format(new Date(form.dateTime))}</p><p>Schedule changes may affect customers with existing bookings.</p></div>}</fieldset>
    <fieldset className="grid gap-4 border border-border bg-surface p-5 sm:grid-cols-2"><legend className="font-bold">Pricing and inventory</legend>{input('ticketPrice')}{input('seatsAvailable')}{mode === 'edit' && <p className="text-sm text-muted sm:col-span-2">Existing bookings retain their original booking price. Additional inventory is managed through Add seats.</p>}{mode === 'edit' && form.ticketPrice !== initial.ticketPrice && <p>Ticket price changed. Review it before saving.</p>}</fieldset>
    <fieldset className="space-y-4 border border-border bg-surface p-5"><legend className="font-bold">Event media</legend>{input('imageUrl')}<EventPoster event={{ ...form, name: form.name || 'event' }} className="aspect-video max-w-sm rounded-lg" /></fieldset>
    {message && <p role="alert">{message}</p>}{uncertain && <Link className="underline" to="/admin/events">Check Manage Events</Link>}
    <div className="flex flex-wrap gap-3"><button className="button-primary" disabled={status === 'saving' || uncertain || Boolean(Object.keys(errors).length) || (mode === 'edit' && !dirty)}>{status === 'saving' ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Create event'}</button><button type="button" onClick={discard} className="min-h-11 px-4 underline">Discard changes</button></div>
  </form></section>;
}
