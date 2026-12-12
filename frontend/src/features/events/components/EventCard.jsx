import { CalendarDays, MapPin } from 'lucide-react';

import EventPoster from './EventPoster.jsx';

const dateLabel = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  hour: 'numeric', minute: '2-digit'
});
const priceLabel = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export default function EventCard({ event, featured = false }) {
  return (
    <article className={`h-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface ${featured ? 'grid md:grid-cols-[1.05fr_1fr]' : ''}`}>
      <EventPoster
        event={event}
        loading={featured ? 'eager' : 'lazy'}
        className={featured ? 'h-40 sm:h-52 md:h-full' : 'aspect-[16/10]'}
      />
      <div className={featured ? 'flex flex-col justify-center p-5 sm:p-6 lg:px-8' : 'p-4 sm:p-5'}>
        <p className="text-xs font-semibold leading-relaxed tracking-wider break-words text-accent-strong uppercase">
          {event.category}
        </p>
        <h3 className={`mt-1 font-display leading-tight font-bold break-words tracking-tight text-ink ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
          {event.name}
        </h3>
        <div className="mt-3 space-y-1.5 text-sm text-muted">
          <p className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
            <time dateTime={event.dateTime}>{dateLabel.format(new Date(event.dateTime))}</time>
          </p>
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
            <span className="min-w-0 break-words">{event.venue}</span>
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="font-semibold text-ink">{event.ticketPrice === 0 ? 'Free' : priceLabel.format(event.ticketPrice)}</p>
          {event.seatsAvailable === 0 && <span className="text-xs font-semibold text-muted">Sold out</span>}
        </div>
      </div>
    </article>
  );
}
