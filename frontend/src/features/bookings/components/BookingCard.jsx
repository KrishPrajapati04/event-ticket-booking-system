import { CalendarDays, Copy, MapPin, Ticket } from 'lucide-react';
import { useState } from 'react';

import EventPoster from '../../events/components/EventPoster.jsx';
import { getEventCategory } from '../../events/eventCategories.js';
import { eventDate, formatRupees, seatCount } from '../../events/eventFormatting.js';

export default function BookingCard({ booking, canCancel, onCancel, now }) {
  const { event, status, bookedAt, tickets, ticketPriceAtBooking, totalPrice, id } = booking;
  const cancelled = status === 'CANCELLED';
  const [copyStatus, setCopyStatus] = useState('');
  const past = status === 'CONFIRMED' && Number.isFinite(Date.parse(event?.dateTime)) && Date.parse(event.dateTime) <= now;

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(id);
      setCopyStatus('Copied');
    } catch {
      setCopyStatus('Unable to copy. Select the reference to copy it.');
    }
  }

  return (
    <article className="grid items-start overflow-hidden rounded-xl p-3 shadow-sm border border-border bg-surface grid-cols-[3.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)]">
      {event ? (
        <EventPoster event={event} className="aspect-square rounded-lg sm:aspect-[4/3]" />
      ) : (
        <div className="grid min-h-28 place-items-center bg-deep text-on-dark">
          <Ticket size={32} aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="min-w-0">
            {event && <p className="mb-1 text-xs font-semibold text-accent-strong">{getEventCategory(event.category).label}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="break-words font-display text-lg font-bold sm:text-xl">{event?.name ?? 'Event details unavailable'}</h3>
              <span className={`rounded-sm px-2 py-1 text-xs font-semibold ${cancelled ? 'bg-canvas text-muted' : 'bg-canvas text-success'}`}>
                {cancelled ? 'Cancelled' : 'Confirmed'}
              </span>
              {past && <span className="text-xs font-medium text-muted">Past event</span>}
            </div>
            {event && (
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
                <p className="flex items-start gap-2">
                  <CalendarDays size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <time dateTime={event.dateTime}>{eventDate.format(new Date(event.dateTime))}</time>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {event.venue}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-dashed border-border px-3 py-2 sm:px-4">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted">Quantity</dt>
              <dd className="font-bold text-ink">{seatCount.format(tickets)} {tickets === 1 ? 'ticket' : 'tickets'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Original price per ticket</dt>
              <dd className="text-muted">{formatRupees(ticketPriceAtBooking)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Total amount</dt>
              <dd className="font-display text-lg font-bold text-ink">{formatRupees(totalPrice)}</dd>
            </div>
            <div className="col-span-2 border-t border-border pt-2 sm:col-span-3">
              <dt className="text-xs text-muted">Booking reference</dt>
              <dd className="flex items-center gap-2"><span className="min-w-0 break-all font-mono text-xs font-medium">{id}</span><button type="button" onClick={copyReference} aria-label="Copy booking reference" className="grid size-9 shrink-0 place-items-center rounded text-muted transition-colors hover:bg-canvas hover:text-ink"><Copy size={16} aria-hidden="true" /></button></dd>
              <span role="status" className="text-xs text-muted">{copyStatus}</span>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-muted">Booked on</dt>
              <dd className="font-medium"><time dateTime={bookedAt}>{eventDate.format(new Date(bookedAt))}</time></dd>
            </div>
          </dl>
          {canCancel && (
            <button type="button" onClick={onCancel}
              className="mt-2 min-h-9 rounded-lg border border-border px-3 text-sm font-semibold text-danger hover:underline">
              Cancel booking
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
