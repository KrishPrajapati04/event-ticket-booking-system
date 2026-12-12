import { Link, useSearchParams } from 'react-router';

import CategoryNavigation from '../components/CategoryNavigation.jsx';
import EventCard from '../components/EventCard.jsx';
import EventFeedStatus from '../components/EventFeedStatus.jsx';
import { useUpcomingEvents } from '../useUpcomingEvents.js';

export default function EventsPage() {
  const [searchParams] = useSearchParams();
  const { status, events, retry } = useUpcomingEvents();
  const category = searchParams.get('category')?.trim();
  const visibleEvents = category
    ? events.filter(event => event.category.trim().toLowerCase() === category.toLowerCase())
    : events;

  return (
    <section aria-labelledby="catalog-title" className="space-y-5 pt-8 pb-12 sm:pt-10">
      <header>
        <h1 id="catalog-title" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Upcoming events</h1>
        <p className="mt-2 text-sm text-muted">Find your next live experience. Make it a date.</p>
        {category && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm text-muted">
            <Link to="/events" className="inline-flex min-h-11 items-center font-semibold text-accent-strong hover:underline">
              Clear category
            </Link>
          </div>
        )}
      </header>
      {status === 'ready' && <CategoryNavigation events={events} selectedCategory={category ?? ''} />}
      {status === 'ready' && visibleEvents.length > 0 ? (
        <section aria-labelledby="catalog-results">
          <h2 id="catalog-results" className="sr-only">Event results</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleEvents.map(event => <li key={event.id}><EventCard event={event} /></li>)}
          </ul>
        </section>
      ) : (
        <EventFeedStatus status={status} retry={retry}
          emptyMessage={category ? 'No upcoming events in this category.' : undefined} />
      )}
    </section>
  );
}
