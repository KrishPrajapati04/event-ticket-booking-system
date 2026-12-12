import { CalendarDays, MapPin, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { getEventCategory } from '../eventCategories.js';
import { eventDate, formatPaise, formatRupees, seatCount } from '../eventFormatting.js';
import { bookEvent } from '../events.service.js';
import { readSession } from '../../../lib/auth/session.js';
import BookingReceipt from './BookingReceipt.jsx';
import EventPoster from './EventPoster.jsx';

export default function EventBookingDialog({ event, availability, onClose, onBooked, refreshAvailability }) {
  const id = useId();
  const dialog = useRef(null);
  const heading = useRef(null);
  const submitting = useRef(false);
  const startsAt = new Date(event.dateTime).getTime();
  const [started, setStarted] = useState(() => !(startsAt > Date.now()));
  const [quantity, setQuantity] = useState('1');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [quantityError, setQuantityError] = useState('');
  const [booking, setBooking] = useState(null);
  const [uncertain, setUncertain] = useState(false);
  const soldOut = event.seatsAvailable < 1;
  const unavailable = started || soldOut || availability === 'unavailable';
  const tickets = Number(quantity);
  const validQuantity = Number.isSafeInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;
  const totalPaise = Math.round(event.ticketPrice * 100) * tickets;
  const validTotal = Number.isSafeInteger(totalPaise) && totalPaise >= 0;

  useEffect(() => {
    const element = dialog.current;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
    heading.current.focus();
    return () => {
      if (typeof element.close === 'function' && element.open) element.close();
    };
  }, []);

  useEffect(() => {
    if (booking) heading.current.focus();
  }, [booking]);

  useEffect(() => {
    if (!Number.isFinite(startsAt)) return;
    let timer;
    function checkStart() {
      const remaining = startsAt - Date.now();
      setStarted(remaining <= 0);
      if (remaining > 0) timer = setTimeout(checkStart, Math.min(remaining, 2_147_483_647));
    }
    checkStart();
    return () => clearTimeout(timer);
  }, [startsAt]);

  function close() {
    if (!submitting.current) onClose();
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')];
    const boundary = event.shiftKey ? controls[0] : controls.at(-1);
    if (controls.length && (document.activeElement === boundary || document.activeElement === heading.current)) {
      event.preventDefault();
      (event.shiftKey ? controls.at(-1) : controls[0]).focus();
    }
  }

  async function submit(formEvent) {
    formEvent.preventDefault();
    if (submitting.current || booking || unavailable || availability !== 'ready') return;
    if (!(startsAt > Date.now())) {
      setStarted(true);
      return;
    }
    if (!validQuantity || !validTotal) {
      setQuantityError(validQuantity ? 'Choose fewer tickets to calculate a valid total.'
        : `Enter a whole number from 1 to ${seatCount.format(event.seatsAvailable)}.`);
      return;
    }

    submitting.current = true;
    setPending(true);
    setError('');
    setQuantityError('');
    try {
      const receipt = await bookEvent(event.id, tickets);
      sessionStorage.removeItem(`eventra.checkout.${readSession()?.user.id}`);
      setBooking(receipt);
      onBooked(receipt.tickets);
      void refreshAvailability();
    } catch (failure) {
      if (failure.uncertain) {
        sessionStorage.setItem(`eventra.checkout.${readSession()?.user.id}`, JSON.stringify({ eventId: event.id, tickets }));
        setUncertain(true);
        setError(failure.message);
        return;
      }
      if (failure.status === 409) {
        setError('Seat availability has changed. Check the latest availability before confirming another booking.');
        void refreshAvailability();
      } else if (!failure.status || failure.status >= 500) {
        setError('Could not verify your booking. Check My Bookings before trying again.');
      } else {
        setError(failure.message);
      }
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} aria-modal="true" aria-labelledby={`${id}-title`} onKeyDown={onKeyDown}
      onCancel={event => { event.preventDefault(); close(); }}
      className="booking-dialog m-auto overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface text-ink shadow-xl backdrop:bg-midnight/75">
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3 sm:px-7">
        <h2 ref={heading} id={`${id}-title`} tabIndex={-1} className="font-display text-xl font-bold">
          {booking ? 'Booking confirmed' : 'Book tickets'}
        </h2>
        <button type="button" aria-label="Close" aria-disabled={pending || undefined} onClick={close}
          className="grid size-11 shrink-0 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink aria-disabled:opacity-60">
          <X size={21} aria-hidden="true" />
        </button>
      </div>
      {booking ? <BookingReceipt booking={booking} event={event} titleId={`${id}-title`} /> : (
        <form noValidate onSubmit={submit} className="space-y-5 p-5 sm:p-7">
          <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <EventPoster event={event} loading="eager" className="aspect-video rounded-md" />
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-semibold text-accent-strong">{getEventCategory(event.category).label}</p>
              <h3 className="break-words font-display text-xl font-bold">{event.name}</h3>
              <div className="space-y-1 text-sm text-muted">
                <p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{event.venue}</p>
                <p className="flex items-start gap-2"><CalendarDays size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <time dateTime={event.dateTime}>{eventDate.format(new Date(event.dateTime))}</time>
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-sm">
            <p>{event.ticketPrice === 0 ? 'Free' : `${formatRupees(event.ticketPrice)} per ticket`}</p>
            <p className="font-semibold text-muted" aria-live="polite">
              {started ? 'Event started' : availability === 'unavailable' ? 'Event no longer available' : soldOut ? 'Sold out'
                : `${seatCount.format(event.seatsAvailable)} ${event.seatsAvailable === 1 ? 'seat' : 'seats'} available`}
            </p>
          </div>
          {!unavailable && (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <label htmlFor={`${id}-quantity`} className="block text-sm font-semibold">Ticket quantity</label>
                <input id={`${id}-quantity`} type="number" step="1" min="1" max={event.seatsAvailable} value={quantity}
                  inputMode="numeric" readOnly={pending} aria-invalid={Boolean(quantityError)}
                  aria-describedby={quantityError ? `${id}-quantity-error` : undefined}
                  onChange={event => { setQuantity(event.target.value); setQuantityError(''); }}
                  className="filter-input mt-2 max-w-36" />
              </div>
              <div>
                <p id={`${id}-estimate`} className="text-sm text-muted">Estimated total</p>
                <output aria-labelledby={`${id}-estimate`} className="font-display text-2xl font-bold">
                  {validQuantity && validTotal ? formatPaise(totalPaise) : '—'}
                </output>
              </div>
            </div>
          )}
          {quantityError && <p id={`${id}-quantity-error`} role="alert" className="text-sm text-danger">{quantityError}</p>}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {uncertain && <a href="/bookings" className="text-sm font-semibold text-accent-strong underline">View My Bookings</a>}
          {pending && <p role="status" className="sr-only">Submitting your booking…</p>}
          {availability === 'loading' && <p role="status" className="text-sm text-muted">Checking current availability…</p>}
          {availability === 'error' && (
            <p className="text-sm text-muted">Could not refresh availability.{' '}
              <button type="button" onClick={refreshAvailability} className="min-h-11 font-semibold text-accent-strong underline">Refresh availability</button>
            </p>
          )}
          <button type="submit" disabled={pending || uncertain || unavailable || availability !== 'ready'} aria-busy={pending}
            className="button-primary w-full">
            {pending ? 'Booking tickets…' : 'Confirm booking'}
          </button>
        </form>
      )}
      {booking && availability === 'loading' && <p role="status" className="px-5 pb-5 text-sm text-muted sm:px-7">Refreshing availability…</p>}
    </dialog>
  );
}
