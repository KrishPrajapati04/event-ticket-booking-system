import { useEffect, useId, useRef, useState } from 'react';
import { addEventSeats, deleteEvent, getEventById, invalidateEventInventory } from '../../events/events.service.js';
import { eventDate, seatCount } from '../../events/eventFormatting.js';

export default function EventActionDialog({ event, action, onClose, onSuccess, onReconcile }) {
  const id = useId();
  const dialog = useRef(null);
  const cancel = useRef(null);
  const submitting = useRef(false);
  const [quantity, setQuantity] = useState('');
  const [pending, setPending] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState('');
  const [latest, setLatest] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const seats = Number(quantity);
  const valid = latest && /^\d+$/.test(quantity) && Number.isSafeInteger(seats) && seats > 0 && Number.isSafeInteger(latest.seatsAvailable + seats);
  const adding = action === 'seats';

  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    if (typeof element.showModal === 'function') element.showModal(); else element.setAttribute('open', '');
    cancel.current.focus();
    return () => {
      if (typeof element.close === 'function' && element.open) element.close();
      const target = previous?.isConnected ? previous : document.getElementById('manage-events-title');
      if (target && target.tabIndex < 0) target.setAttribute('tabindex', '-1');
      target?.focus();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getEventById(event.id, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) { setLatest(result); setLoadError(false); }
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
    return () => controller.abort();
  }, [event.id, attempt]);

  function close() { if (!submitting.current && !uncertain) onClose(); }
  function keyDown(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key !== 'Tab') return;
    const controls = [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    if (document.activeElement === (e.shiftKey ? controls[0] : controls.at(-1))) {
      e.preventDefault(); (e.shiftKey ? controls.at(-1) : controls[0]).focus();
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (submitting.current || uncertain || !latest || (adding && !valid)) return;
    submitting.current = true; setPending(true); setError('');
    try {
      const updated = adding ? await addEventSeats(event.id, seats) : await deleteEvent(event.id);
      onSuccess(updated);
    } catch (failure) {
      if (failure.uncertain || !failure.status || failure.status >= 500) {
        invalidateEventInventory();
        setUncertain(true);
        setError('The request result is uncertain. Refresh the event list and review its current state before taking further action.');
      } else if (failure.status === 409) {
        setError(adding ? 'Seats could not be added because availability changed or exceeds the allowed limit. Refresh and check the current inventory.' : 'This event cannot be deleted while it has confirmed bookings.');
      } else if (failure.status === 401 || failure.status === 403) {
        setError('You are not authorized to perform this action. Sign in with an administrator account.');
      } else setError(failure.message);
    } finally { submitting.current = false; setPending(false); }
  }
  return <dialog ref={dialog} aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onKeyDown={keyDown} onCancel={e => { e.preventDefault(); close(); }} className="booking-dialog m-auto w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-border bg-surface text-ink shadow-xl backdrop:bg-midnight/75">
    <form onSubmit={submit} className="space-y-4 p-5 sm:p-6">
      <h2 id={`${id}-title`} className="font-display text-xl font-bold">{adding ? 'Add seats' : 'Delete event?'}</h2>
      <div><p className="break-words font-semibold">{latest?.name ?? event.name}</p><p className="text-sm text-muted">Event code: {latest?.eventCode ?? event.eventCode}</p></div>
      {!latest && (loadError ? <p role="alert">Could not load current event details. <button type="button" className="underline" onClick={() => { setLoadError(false); setAttempt(n => n + 1); }}>Retry</button></p> : <p role="status">Checking current event details…</p>)}
      {latest && (adding ? <><p id={`${id}-description`} className="text-sm text-muted">Current availability: {seatCount.format(latest.seatsAvailable)} seats. Existing bookings are unaffected.</p><label htmlFor={`${id}-seats`} className="block text-sm font-semibold">Additional Seats</label><input id={`${id}-seats`} className="filter-input" type="text" inputMode="numeric" readOnly={pending || uncertain} value={quantity} onChange={e => setQuantity(e.target.value)} aria-invalid={quantity !== '' && !valid} aria-describedby={`${id}-help`} /><div id={`${id}-help`} aria-live="polite" className="space-y-1 rounded-lg bg-canvas p-3 text-sm text-ink">{quantity && !valid ? 'Enter a positive whole number within the safe inventory limit.' : valid ? <><p>Current availability: {seatCount.format(latest.seatsAvailable)} seats</p><p>Additional seats: {seatCount.format(seats)}</p><p>Estimated availability: {seatCount.format(latest.seatsAvailable + seats)} seats</p><p>Final availability may change with concurrent bookings.</p></> : 'Enter the number of seats to add.'}</div></> : <div id={`${id}-description`} className="space-y-2 text-sm text-muted"><p>Schedule: {eventDate.format(new Date(latest.dateTime))}</p><p>Current availability: {seatCount.format(latest.seatsAvailable)} seats</p><p>Events with confirmed bookings cannot be deleted. Events with cancelled booking history are archived.</p></div>)}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {uncertain && <button type="button" className="font-semibold text-accent-strong underline" onClick={onReconcile}>Refresh event list</button>}
      <div className="flex flex-wrap justify-end gap-3"><button ref={cancel} type="button" disabled={pending || uncertain} onClick={close} className="min-h-11 rounded border border-border px-4 font-semibold disabled:opacity-50">Cancel</button><button type="submit" disabled={pending || uncertain || !latest || (adding && !valid)} className={adding ? 'button-primary disabled:opacity-50' : 'inline-flex min-h-11 items-center justify-center rounded bg-danger px-4 font-semibold text-white hover:bg-danger/90 disabled:opacity-50'}>{pending ? 'Working…' : adding ? (valid ? `Add ${seatCount.format(seats)} ${seats === 1 ? 'seat' : 'seats'}` : 'Add seats') : 'Delete event'}</button></div>
    </form>
  </dialog>;
}
