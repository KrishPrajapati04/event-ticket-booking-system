import { Check, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { formatRupees } from '../eventFormatting.js';

export default function BookingReceipt({ booking, event, titleId }) {
  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div role="status" aria-labelledby={titleId} className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex items-center gap-3 bg-selected px-5 py-3 text-ink">
          <Check className="text-success" size={20} aria-hidden="true" />
          <p className="break-words font-display text-lg font-bold">{event.name}</p>
        </div>
        <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
          <div>
            <dt className="text-muted">Tickets</dt>
            <dd className="font-semibold">{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</dd>
          </div>
          <div>
            <dt className="text-muted">Total</dt>
            <dd className="font-semibold">{formatRupees(booking.totalPrice)}</dd>
          </div>
          <div className="col-span-2 border-t border-dashed border-border pt-4">
            <dt className="text-muted">Booking reference</dt>
            <dd className="break-all font-mono text-sm font-semibold">{booking.id}</dd>
          </div>
        </dl>
      </div>
      <Link to="/bookings" className="button-primary w-full sm:w-auto">
        My Bookings <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </div>
  );
}
