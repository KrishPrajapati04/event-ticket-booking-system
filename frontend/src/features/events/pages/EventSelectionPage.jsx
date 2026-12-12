import { ArrowLeft, Ticket } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router';

import EventCard from '../components/EventCard.jsx';

export default function EventSelectionPage({ booking = false }) {
  const { id } = useParams();
  const { state } = useLocation();
  const event = state?.event?.id === id ? state.event : null;

  return (
    <section className="space-y-5 py-8 sm:py-10" aria-labelledby="selection-title">
      <Link to="/events" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-strong hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Back to events
      </Link>
      <h1 id="selection-title" className="font-display text-3xl font-bold tracking-tight">{booking ? 'Book tickets' : 'Your selected event'}</h1>
      {event && <EventCard event={event} featured showBookingAction={!booking} />}
      {booking || !event ? (
        <div className="flex items-start gap-3 border-l-2 border-accent bg-surface p-5 text-sm leading-relaxed text-muted" role="status">
          <Ticket size={22} className="shrink-0 text-accent-strong" aria-hidden="true" />
          <p>{event
            ? 'Online ticket booking will be available here soon. No seats have been reserved.'
            : 'Choose an event from the catalog to view its details and ticket availability.'}</p>
        </div>
      ) : null}
    </section>
  );
}
