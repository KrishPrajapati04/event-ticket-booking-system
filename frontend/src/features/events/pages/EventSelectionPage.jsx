import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate, useParams } from 'react-router';

import EventBookingDialog from '../components/EventBookingDialog.jsx';
import EventCard from '../components/EventCard.jsx';
import { getEventById, getEventInventoryVersion, invalidateEventInventory } from '../events.service.js';

export default function EventSelectionPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const booking = Boolean(useMatch('/events/:id/book'));
  const initialEvent = state?.event?.id === id ? state.event : null;
  return <EventSelection key={id} id={id} initialEvent={initialEvent} booking={booking} bookingFrom={state?.bookingFrom} />;
}

function EventSelection({ id, initialEvent, booking, bookingFrom }) {
  const navigate = useNavigate();
  const [event, setEvent] = useState(initialEvent);
  const [availability, setAvailability] = useState('loading');

  const readAvailability = useCallback(signal => getEventById(id, { signal })
    .then(updated => {
      if (signal?.aborted) return;
      setEvent(updated);
      setAvailability('ready');
    })
    .catch(error => {
      if (signal?.aborted) return;
      setAvailability(error.status === 404 ? 'unavailable' : 'error');
    }), [id]);

  useEffect(() => {
    const controller = new AbortController();
    void readAvailability(controller.signal);
    return () => controller.abort();
  }, [readAvailability]);

  function refreshAvailability() {
    setAvailability('loading');
    return readAvailability();
  }

  function onBooked(tickets) {
    setEvent(previous => ({ ...previous, seatsAvailable: Math.max(0, previous.seatsAvailable - tickets) }));
    invalidateEventInventory();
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
        <div className="flex items-start gap-3 border-l-2 border-accent bg-surface p-5 text-sm leading-relaxed text-muted"
          role={availability === 'error' ? 'alert' : 'status'}>
          <p>{availability === 'loading' ? 'Loading event details…' : availability === 'unavailable'
            ? 'This event is unavailable or has already started.' : 'Could not load this event. Check your connection and try again.'}</p>
        </div>
      )}
      {availability === 'error' && (
        <button type="button" onClick={refreshAvailability} className="min-h-11 font-semibold text-accent-strong underline">
          Retry loading event
        </button>
      )}
      {!booking && event && availability !== 'ready' && (
        <div className="text-sm text-muted">
          {availability === 'loading' && <p role="status">Verifying current event details…</p>}
          {availability === 'unavailable' && <p>This event is no longer available for booking.</p>}
        </div>
      )}
      {booking && event && (
        <EventBookingDialog event={event} availability={availability} onClose={closeBooking}
          onBooked={onBooked} refreshAvailability={refreshAvailability} />
      )}
    </section>
  );
}
