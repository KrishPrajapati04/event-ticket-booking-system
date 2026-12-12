import { ArrowLeft, Ticket } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate, useParams } from 'react-router';

import EventBookingDialog from '../components/EventBookingDialog.jsx';
import EventCard from '../components/EventCard.jsx';
import { getEventInventoryVersion, getUpcomingEvents } from '../events.service.js';

export default function EventSelectionPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const booking = Boolean(useMatch('/events/:id/book'));
  const initialEvent = state?.event?.id === id ? state.event : null;
  const stale = Boolean(initialEvent && state.inventoryVersion !== undefined && state.inventoryVersion !== getEventInventoryVersion());
  return <EventSelection key={id} id={id} initialEvent={initialEvent} stale={stale} booking={booking} bookingFrom={state?.bookingFrom} />;
}

function EventSelection({ id, initialEvent, stale, booking, bookingFrom }) {
  const navigate = useNavigate();
  const [event, setEvent] = useState(initialEvent);
  const [availability, setAvailability] = useState(stale ? 'loading' : 'ready');

  const readAvailability = useCallback(signal => getUpcomingEvents({ signal })
    .then(events => {
      if (signal?.aborted) return;
      const updated = events.find(record => record.id === id);
      if (updated) setEvent(updated);
      setAvailability(updated ? 'ready' : 'unavailable');
    })
    .catch(() => {
      if (!signal?.aborted) setAvailability('error');
    }), [id]);

  useEffect(() => {
    if (!stale) return;
    const controller = new AbortController();
    void readAvailability(controller.signal);
    return () => controller.abort();
  }, [stale, readAvailability]);

  function refreshAvailability() {
    setAvailability('loading');
    return readAvailability();
  }

  function onBooked(tickets) {
    setEvent(previous => ({ ...previous, seatsAvailable: Math.max(0, previous.seatsAvailable - tickets) }));
  }

  function closeBooking() {
    const details = `/events/${id}`;
    const destination = bookingFrom === '/' || bookingFrom === '/events' || bookingFrom?.startsWith('/events?')
      ? bookingFrom : details;
    navigate(destination, {
      replace: true,
      state: { event, focusBookingEventId: id, inventoryVersion: getEventInventoryVersion() }
    });
  }

  const canShowBookingAction = !booking && availability === 'ready';

  return (
    <section className="space-y-5 py-8 sm:py-10" aria-labelledby="selection-title">
      <Link to="/events" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-strong hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Back to events
      </Link>
      <h1 id="selection-title" className="font-display text-3xl font-bold tracking-tight">Your selected event</h1>
      {event && <EventCard event={event} featured showBookingAction={canShowBookingAction} showAvailability={availability === 'ready'} />}
      {!event && (
        <div className="flex items-start gap-3 border-l-2 border-accent bg-surface p-5 text-sm leading-relaxed text-muted" role="status">
          <Ticket size={22} className="shrink-0 text-accent-strong" aria-hidden="true" />
          <p>Choose an event from the catalog to view its details and ticket availability.</p>
        </div>
      )}
      {!booking && event && availability !== 'ready' && (
        <div className="text-sm text-muted">
          {availability === 'loading' && <p role="status">Refreshing availability…</p>}
          {availability === 'unavailable' && <p>This event is no longer available for booking.</p>}
          {availability === 'error' && (
            <button type="button" onClick={refreshAvailability} className="min-h-11 font-semibold text-accent-strong underline">
              Refresh availability
            </button>
          )}
        </div>
      )}
      {booking && event && (
        <EventBookingDialog event={event} availability={availability} onClose={closeBooking}
          onBooked={onBooked} refreshAvailability={refreshAvailability} />
      )}
    </section>
  );
}
