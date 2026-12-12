import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { getEventInventoryVersion } from '../events.service.js';

export default function EventBookingAction({ event }) {
  const { pathname, search, state, key } = useLocation();
  const action = useRef(null);
  const startsAt = new Date(event.dateTime).getTime();
  const [now, setNow] = useState(() => Date.now());
  const started = !Number.isFinite(startsAt) || startsAt <= now;
  const soldOut = event.seatsAvailable <= 0;
  const restoreFocus = state?.focusBookingEventId === event.id;

  useEffect(() => {
    if (!restoreFocus) return;
    const target = action.current;
    if (target.disabled) {
      target.closest('article')?.querySelector('h3 a')?.focus();
    } else {
      target.focus();
    }
  }, [key, restoreFocus]);

  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(startsAt - now, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [startsAt, now, started]);

  if (started || soldOut) {
    return <button ref={action} type="button" className="button-primary event-booking" disabled>{started ? 'Event started' : 'Sold out'}</button>;
  }

  return (
    <Link ref={action} to={`/events/${event.id}/book`}
      state={{ event, bookingFrom: pathname + search, inventoryVersion: getEventInventoryVersion() }}
      className="button-primary event-booking"
      onClick={click => {
        if (Date.now() >= startsAt) {
          click.preventDefault();
          setNow(Date.now());
        }
      }}>
      Book tickets <ArrowUpRight size={18} aria-hidden="true" />
    </Link>
  );
}
