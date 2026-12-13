import { ArrowRight, Ticket } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';

import { invalidateEventInventory } from '../../events/events.service.js';
import { cancelBooking, getMyBookings } from '../bookings.service.js';
import BookingCard from '../components/BookingCard.jsx';
import CancelBookingDialog from '../components/CancelBookingDialog.jsx';

const tabs = [
  { key: 'all', label: 'All', empty: 'No bookings yet.' },
  { key: 'upcoming', label: 'Upcoming', empty: 'No upcoming bookings.' },
  { key: 'past', label: 'Past', empty: 'No past bookings.' },
  { key: 'cancelled', label: 'Cancelled', empty: 'No cancelled bookings.' }
];

function startsAt(booking) {
  return booking.event?.dateTime ? Date.parse(booking.event.dateTime) : NaN;
}

function bookingGroup(booking, now) {
  if (booking.status === 'CANCELLED') return 'cancelled';
  return startsAt(booking) > now ? 'upcoming' : 'past';
}

export default function MyBookingsPage() {
  const id = useId();
  const [bookings, setBookings] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState('all');
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState(null);
  const [cancelState, setCancelState] = useState('idle');
  const [cancelError, setCancelError] = useState('');
  const [cancelUncertain, setCancelUncertain] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const historyRequest = useRef(null);
  const submitting = useRef(false);
  const trigger = useRef(null);
  const tabButtons = useRef({});

  const refreshHistory = useCallback(() => {
    historyRequest.current?.abort();
    const controller = new AbortController();
    historyRequest.current = controller;
    const { signal } = controller;
    return getMyBookings(signal)
      .then(records => {
        if (signal.aborted) return;
        setBookings(records);
        setNow(Date.now());
        setLoadError(false);
      })
      .catch(() => {
        if (!signal.aborted) setLoadError(true);
      });
  }, []);

  useEffect(() => {
    void refreshHistory();
    return () => {
      historyRequest.current?.abort();
      historyRequest.current = null;
    };
  }, [refreshHistory]);

  const nextStart = bookings?.reduce((next, booking) => {
    const start = startsAt(booking);
    return booking.status === 'CONFIRMED' && start > now ? Math.min(next, start) : next;
  }, Infinity);

  useEffect(() => {
    if (!Number.isFinite(nextStart)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(Math.max(nextStart - Date.now(), 0), 2_147_483_647));
    return () => clearTimeout(timer);
  }, [nextStart, now]);

  useEffect(() => {
    if (!selected && trigger.current) {
      const target = trigger.current.isConnected ? trigger.current : tabButtons.current[tab];
      target?.focus();
      trigger.current = null;
    }
  }, [selected, tab]);

  function handleTabKey(event, index) {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    const destination = destinations[event.key];
    if (!Number.isInteger(destination)) return;
    event.preventDefault();
    const { key } = tabs[destination];
    setTab(key);
    tabButtons.current[key]?.focus();
  }

  function openCancellation(booking, button) {
    if (booking.status !== 'CONFIRMED' || !(startsAt(booking) > now)) return;
    trigger.current = button;
    setSelected(booking);
    setCancelState('idle');
    setCancelError('');
    setCancelUncertain(false);
    setAnnouncement('');
  }

  async function confirmCancellation() {
    if (submitting.current || cancelState === 'conflict' || !selected) return;
    const current = bookings.find(booking => booking.id === selected.id);
    if (!current || current.status !== 'CONFIRMED' || !(startsAt(current) > Date.now())) {
      setCancelError('This booking can no longer be cancelled.');
      setCancelState('conflict');
      return;
    }

    submitting.current = true;
    setCancelState('pending');
    setCancelError('');
    try {
      const cancelled = await cancelBooking(current.id);
      invalidateEventInventory();
      if (!historyRequest.current) return;
      setBookings(previous => previous.map(booking => booking.id === cancelled.id
        ? { ...booking, status: cancelled.status, cancelledAt: cancelled.cancelledAt }
        : booking));
      setAnnouncement('Booking cancelled.');
      setSelected(null);
      setCancelState('idle');
      void refreshHistory();
    } catch (error) {
      if (error.uncertain) {
        sessionStorage.setItem(`eventra.cancel.${selected.userId}`, selected.id);
        setCancelUncertain(true);
        setCancelError(error.message);
        return;
      }
      if (error.status === 409) invalidateEventInventory();
      if (!historyRequest.current) return;
      if (error.status === 409) {
        setCancelState('conflict');
        setCancelError(error.message);
        void refreshHistory();
      } else {
        setCancelState('idle');
        setCancelError(error.message);
      }
    } finally {
      submitting.current = false;
    }
  }

  const visibleBookings = bookings?.filter(booking => tab === 'all' || bookingGroup(booking, now) === tab) ?? [];
  const currentSelection = selected && bookings?.find(booking => booking.id === selected.id);
  const canConfirm = currentSelection?.status === 'CONFIRMED' && startsAt(currentSelection) > now && cancelState !== 'conflict';

  return (
    <section aria-labelledby={id} className="mx-auto max-w-5xl space-y-5 py-8 sm:py-10">
      <header className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-deep text-on-dark">
          <Ticket size={24} aria-hidden="true" />
        </span>
        <h1 id={id} className="font-display text-3xl font-bold tracking-tight sm:text-4xl">My bookings</h1>
      </header>

      {!bookings && !loadError && <p role="status" className="rounded-lg border border-border bg-surface p-5 text-muted">Loading your bookings…</p>}
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 text-sm">
          <p role="alert">{bookings ? 'Could not refresh booking history.' : 'Could not load your bookings.'}</p>
          <button type="button" className="min-h-11 font-semibold text-accent-strong underline"
            onClick={() => { setLoadError(false); void refreshHistory(); }}>
            Try again
          </button>
        </div>
      )}
      {announcement && <p role="status" className="rounded-md border border-border bg-surface px-4 py-3 text-sm font-semibold">{announcement}</p>}
      {bookings && (
        <>
          <div role="tablist" aria-label="Booking history" className="flex flex-wrap gap-1 border-b border-border pb-1">
            {tabs.map(({ key, label }, index) => (
              <button key={key} ref={element => { tabButtons.current[key] = element; }} id={`${id}-${key}`}
                type="button" role="tab" aria-selected={tab === key} aria-controls={`${id}-${key}-panel`} tabIndex={tab === key ? 0 : -1}
                onClick={() => setTab(key)} onKeyDown={event => handleTabKey(event, index)}
                className="min-h-10 rounded-lg px-3 text-sm font-semibold text-muted transition-colors duration-150 hover:bg-canvas aria-selected:bg-selected aria-selected:text-accent-strong">
                {label}
              </button>
            ))}
          </div>
          {tabs.map(({ key, empty }) => (
            <div key={key} id={`${id}-${key}-panel`} role="tabpanel" aria-labelledby={`${id}-${key}`}
              hidden={tab !== key} tabIndex={0}>
              {tab === key && (visibleBookings.length ? (
                <ul className="space-y-4">
                  {visibleBookings.map(booking => (
                    <li key={booking.id}>
                      <BookingCard booking={booking} now={now} canCancel={booking.status === 'CONFIRMED' && startsAt(booking) > now}
                        onCancel={event => openCancellation(booking, event.currentTarget)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="space-y-2 rounded-lg border border-border bg-surface p-5 sm:p-6">
                  <p className="font-semibold">{empty}</p>
                  {(key === 'all' || key === 'upcoming') && (
                    <Link to="/events" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-strong hover:underline">
                      Browse events <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          ))}
        </>
      )}
      {selected && (
        <CancelBookingDialog booking={selected} pending={cancelState === 'pending'} error={cancelError}
          canConfirm={canConfirm} onConfirm={confirmCancellation}
          onDismiss={() => { setSelected(null); }} />
      )}
      {cancelUncertain && <Link to="/bookings" className="text-sm font-semibold text-accent-strong underline">View My Bookings</Link>}
    </section>
  );
}
