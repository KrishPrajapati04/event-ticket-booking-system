import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { useAuth } from '../../auth/context/useAuth.js';
import EventCard from '../../events/components/EventCard.jsx';
import EventFeedStatus from '../../events/components/EventFeedStatus.jsx';
import { useUpcomingEvents } from '../../events/useUpcomingEvents.js';

const heroPhoto = `${import.meta.env.BASE_URL}images/explore-concert.jpg`;

function ExploreHero() {
  return (
    <section className="explore-hero relative isolate overflow-hidden rounded-xl bg-midnight text-on-dark" aria-labelledby="discovery-title">
      <img src={heroPhoto} alt="" fetchPriority="high" width="1600" height="1067"
        className="absolute inset-0 -z-20 size-full object-cover object-[63%_51%]" />
      <div className="flex min-h-60 flex-col items-start justify-center px-5 pt-7 pb-11 sm:min-h-68 sm:px-10 lg:px-12">
        <h1 id="discovery-title" className="max-w-lg font-display text-[clamp(1.875rem,9vw,2.25rem)] leading-[1.08] font-bold tracking-tight sm:text-5xl">
          Discover events.
        </h1>
        <p className="mt-4 max-w-xs text-sm leading-relaxed text-on-dark sm:max-w-sm sm:text-base">
          Find your next concert, screening, or night at the theatre.
        </p>
        <Link to="/events" className="button-primary mt-5 sm:mt-6">
          Explore Events <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <a
        href="https://www.pexels.com/photo/blue-light-over-crowd-at-concert-at-night-14399265/"
        className="absolute right-3 bottom-3 rounded-sm bg-midnight/95 px-2 py-1 text-[0.6875rem] text-muted-on-dark underline decoration-border-on-dark underline-offset-2 hover:text-on-dark"
        target="_blank"
        rel="noreferrer"
      >
        Photo by Luis Quintero
      </a>
    </section>
  );
}

function CategoryNavigation({ events }) {
  const categories = new Map();
  for (const { category } of events) {
    const name = category.trim();
    const key = name.toLowerCase();
    if (name && !categories.has(key)) categories.set(key, name);
  }
  if (!categories.size) return null;

  return (
    <section aria-labelledby="explore-categories" className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-4">
      <h2 id="explore-categories" className="text-sm font-semibold text-ink">Browse by category</h2>
      <ul className="flex min-w-0 flex-wrap gap-2">
        {[...categories.values()].map(category => (
          <li key={category} className="min-w-0 max-w-full">
            <Link to={`/events?category=${encodeURIComponent(category)}`}
              className="inline-flex min-h-10 max-w-full items-center rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium break-all text-ink transition-colors hover:border-accent hover:text-accent-strong">
              {category}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ExploreEvents() {
  const { status, events, retry } = useUpcomingEvents();
  if (status !== 'ready' || events.length === 0) {
    return <EventFeedStatus status={status} retry={retry} />;
  }

  // The list endpoint orders events by date and then ID.
  const featured = events[0];
  const upcoming = events.slice(1, 4);

  return (
    <>
      <CategoryNavigation events={events} />
      <section aria-labelledby="explore-featured" className="space-y-3">
        <h2 id="explore-featured" className="font-display text-xl font-bold tracking-tight sm:text-2xl">Featured event</h2>
        <EventCard event={featured} featured />
      </section>
      <section aria-label="Upcoming events" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">Coming Up Next</h2>
          <Link to="/events" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-strong hover:underline">
            View All Events <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {upcoming.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map(event => <li key={event.id}><EventCard event={event} /></li>)}
          </ul>
        ) : (
          <EventFeedStatus emptyMessage="No other upcoming events right now." />
        )}
      </section>
    </>
  );
}

export default function DiscoveryPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-5 pt-4 pb-10 sm:pt-5 sm:pb-12">
      <ExploreHero />
      {user && <ExploreEvents key={user.id} />}
    </div>
  );
}
