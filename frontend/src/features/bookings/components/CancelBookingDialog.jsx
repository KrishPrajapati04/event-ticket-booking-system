import { useEffect, useId, useRef } from 'react';

import { seatCount } from '../../events/eventFormatting.js';

export default function CancelBookingDialog({ booking, pending, error, canConfirm, onDismiss, onConfirm }) {
  const id = useId();
  const dialog = useRef(null);
  const keep = useRef(null);
  const confirm = useRef(null);
  const quantity = seatCount.format(booking.tickets);

  useEffect(() => {
    const element = dialog.current;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
    keep.current.focus();
    return () => {
      if (typeof element.close === 'function' && element.open) element.close();
    };
  }, []);

  function dismiss(event) {
    event.preventDefault();
    onDismiss();
  }

  function handleKeys(event) {
    if (event.key === 'Escape') dismiss(event);
    if (event.key !== 'Tab') return;

    const lastControl = confirm.current.disabled ? keep.current : confirm.current;
    if (document.activeElement === (event.shiftKey ? keep.current : lastControl)) {
      event.preventDefault();
      (event.shiftKey ? lastControl : keep.current).focus();
    }
  }

  return (
    <dialog ref={dialog} aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
      onCancel={dismiss} onKeyDown={handleKeys}
      className="booking-dialog m-auto max-w-md overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface text-ink shadow-xl backdrop:bg-midnight/75">
      <form onSubmit={event => { event.preventDefault(); onConfirm(); }}>
        <div className="space-y-3 border-b border-border p-5 sm:p-6">
          <h2 id={`${id}-title`} className="font-display text-xl font-bold">Cancel booking?</h2>
          <p className="break-words font-semibold">{booking.event?.name ?? 'Event booking'}</p>
          <p id={`${id}-description`} className="text-sm leading-relaxed text-muted">
            {booking.tickets === 1 ? 'The ticket in this booking will be cancelled.'
              : `This will cancel all ${quantity} tickets in this booking.`}
          </p>
          {(error || (!canConfirm && !pending)) && (
            <p role="alert" className="text-sm text-danger">{error || 'This booking can no longer be cancelled.'}</p>
          )}
          {pending && <p role="status" className="sr-only">Cancelling your booking…</p>}
        </div>
        <div className="flex flex-wrap justify-end gap-3 p-5 sm:p-6">
          <button ref={keep} type="button" aria-disabled={pending || undefined} onClick={onDismiss}
            className="min-h-12 rounded border border-border bg-canvas px-4 text-sm font-semibold hover:bg-surface aria-disabled:opacity-60">
            Keep booking
          </button>
          <button ref={confirm} type="submit" disabled={pending || !canConfirm} aria-busy={pending}
            className="inline-flex min-h-12 items-center justify-center rounded bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-60">
            {pending ? 'Cancelling…' : 'Confirm cancellation'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
