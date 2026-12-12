import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';

export default function EventBookingAction({ event }) {
  const startsAt = new Date(event.dateTime).getTime();
  const [now, setNow] = useState(() => Date.now());
  const started = !Number.isFinite(startsAt) || startsAt <= now;
  const soldOut = event.seatsAvailable <= 0;

  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(startsAt - now, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [startsAt, now, started]);

  if (started || soldOut) {
    return <button type="button" className="button-primary event-booking" disabled>{started ? 'Event started' : 'Sold out'}</button>;
  }

  return (
    <Link to={`/events/${event.id}/book`} state={{ event }} className="button-primary event-booking"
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
