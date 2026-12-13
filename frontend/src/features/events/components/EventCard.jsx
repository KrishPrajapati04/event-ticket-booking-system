import { CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router';

import { getEventCategory } from '../eventCategories.js';
import { availabilityTone, eventDate, eventPrice, seatCount } from '../eventFormatting.js';
import { getEventInventoryVersion } from '../events.service.js';
import EventBookingAction from './EventBookingAction.jsx';
import EventPoster from './EventPoster.jsx';

export default function EventCard({ event, featured = false, showBookingAction = true, showAvailability = true }) {
  const { label, icon: CategoryIcon } = getEventCategory(event.category);

  return (
    <article className={`event-card grid h-full min-w-0 grid-rows-[auto_1fr] overflow-hidden rounded-xl shadow-sm border border-border bg-surface ${featured ? 'md:grid-cols-[1.05fr_1fr] md:grid-rows-1' : ''}`}>
      <EventPoster
        event={event}
        loading={featured ? 'eager' : 'lazy'}
        className={featured ? 'h-44 sm:h-56 md:h-full md:min-h-72' : 'aspect-[16/10]'}
      />
      <div className={`flex min-w-0 flex-col ${featured ? 'p-5 sm:p-6 lg:px-8' : 'p-4 sm:p-5'}`}>
        <p className="flex items-center gap-1.5 text-xs font-semibold leading-relaxed tracking-wide text-accent-strong">
          <CategoryIcon size={15} className="shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{label}</span>
        </p>
        <h3 className={`mt-1.5 font-display leading-tight font-bold break-words tracking-tight text-ink ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
          <Link to={`/events/${event.id}`} state={{ event, inventoryVersion: getEventInventoryVersion() }}
            className="transition-colors hover:text-accent-strong">{event.name}</Link>
        </h3>
        <div className="mt-2 space-y-1 text-sm text-muted">
          <p className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
            <time dateTime={event.dateTime}>{eventDate.format(new Date(event.dateTime))}</time>
          </p>
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 shrink-0" size={16} aria-hidden="true" />
            <span className="min-w-0 break-words">{event.venue}</span>
          </p>
        </div>
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-border pt-3">
            <p className="text-lg font-semibold text-ink">{eventPrice(event.ticketPrice)}</p>
            {showAvailability && <p className={`text-xs font-medium ${availabilityTone(event.seatsAvailable)}`}>{' '}{seatCount.format(event.seatsAvailable)} {event.seatsAvailable === 1 ? 'seat' : 'seats'} available</p>}
          </div>
          {showBookingAction && <div className="mt-3"><EventBookingAction event={event} /></div>}
        </div>
      </div>
    </article>
  );
}
