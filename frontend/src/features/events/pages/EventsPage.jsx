import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router';

import CategoryNavigation from '../components/CategoryNavigation.jsx';
import EventCard from '../components/EventCard.jsx';
import EventFeedStatus from '../components/EventFeedStatus.jsx';
import EventFilters from '../components/EventFilters.jsx';
import { getEventCategory } from '../eventCategories.js';
import { filterLabels, readEventFilters, validateEventFilters } from '../eventFilters.js';
import { getEventInventoryVersion } from '../events.service.js';
import { useUpcomingEvents } from '../useUpcomingEvents.js';

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterFocus = useRef(null);
  const { state } = useLocation();
  const filters = readEventFilters(searchParams);
  const valid = Object.keys(validateEventFilters(filters)).length === 0;
  const applied = Object.entries(filters);
  const { status, events, allEvents, retry } = useUpcomingEvents({
    filters, enabled: valid,
    initialEvents: state?.inventoryVersion === getEventInventoryVersion() && Array.isArray(state.catalogEvents) ? state.catalogEvents : null
  });

  useLayoutEffect(() => {
    if (!filterFocus.current) return;
    const name = filterFocus.current;
    filterFocus.current = null;
    document.querySelector(`[aria-label="Event search and filters"] [name="${name}"]`)?.focus();
  }, [searchParams]);

  function apply(next) {
    const active = document.activeElement;
    if (active?.form?.getAttribute('aria-label') === 'Event search and filters' && active.name) {
      filterFocus.current = active.name;
    }
    setSearchParams(next);
  }

  function withoutFilter(key) {
    const next = { ...filters };
    delete next[key];
    return next;
  }

  return (
    <section aria-labelledby="catalog-title" className="space-y-5 pt-8 pb-12 sm:pt-10">
      <header>
        <h1 id="catalog-title" className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Upcoming events</h1>
        <p className="mt-2 text-sm text-muted">Find your next live experience. Make it a date.</p>
        {filters.category && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm text-muted">
            <Link to={{ pathname: '/events', search: new URLSearchParams(withoutFilter('category')).toString() }}
              className="inline-flex min-h-11 items-center font-semibold text-accent-strong hover:underline">
              Clear category
            </Link>
          </div>
        )}
      </header>
      <EventFilters key={searchParams.toString()} filters={filters} events={allEvents} onApply={apply} onReset={() => apply({})} />
      <CategoryNavigation events={allEvents} selectedCategory={filters.category ?? ''} filters={filters} />
      {valid && applied.length > 0 && (
        <ul aria-label="Applied filters" className="flex flex-wrap gap-2">
          {applied.map(([key, value]) => (
            <li key={key}>
              <button type="button" onClick={() => apply(withoutFilter(key))} aria-label={`Remove ${filterLabels[key].toLowerCase()} filter`}
                className="inline-flex min-h-9 max-w-full items-center gap-2 rounded border border-border bg-surface px-2.5 py-1 text-xs text-muted hover:border-accent hover:text-accent-strong">
                <span className="min-w-0 break-words">{filterLabels[key]}: {key === 'category' ? getEventCategory(value).label : value}</span>
                <X size={14} className="shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-muted">{status === 'loading' ? 'Loading upcoming events…' : status === 'ready' ? `${events.length} upcoming ${events.length === 1 ? 'event' : 'events'}${applied.length ? ' matching your filters' : ''}` : ''}</p>
      {status === 'ready' && events.length > 0 ? (
        <section aria-labelledby="catalog-results">
          <h2 id="catalog-results" className="sr-only">Event results</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map(event => <li key={event.id}><EventCard event={event} /></li>)}
          </ul>
        </section>
      ) : status !== 'idle' ? (
        <EventFeedStatus status={status} retry={retry}
          emptyMessage={applied.length ? 'No events match your filters.' : undefined} announceLoading={false} />
      ) : null}
    </section>
  );
}
