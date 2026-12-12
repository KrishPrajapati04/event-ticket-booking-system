import { LayoutGrid } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';

import { getEventCategory } from '../eventCategories.js';
import { getEventInventoryVersion } from '../events.service.js';

export default function CategoryNavigation({ events, selectedCategory, filters = {} }) {
  const headingId = useId();
  const categories = new Map();
  for (const { category } of events) {
    const value = category.trim();
    const key = value.toLowerCase();
    if (value && !categories.has(key)) categories.set(key, value);
  }
  if (!categories.size) return null;
  const state = { catalogEvents: events, inventoryVersion: getEventInventoryVersion() };

  return (
    <section aria-labelledby={headingId} className="space-y-3 border-b border-border pb-4">
      <h2 id={headingId} className="text-sm font-semibold text-ink">Browse by category</h2>
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link to="/events" state={state} className="category-link" aria-current={selectedCategory === '' ? 'page' : undefined}>
            <LayoutGrid size={17} aria-hidden="true" /> All events
          </Link>
        </li>
        {[...categories].map(([key, value]) => {
          const { label, icon: Icon } = getEventCategory(value);
          return (
            <li key={key} className="min-w-0 max-w-full">
              <Link to={`/events?${new URLSearchParams({ ...filters, category: value })}`} state={state} className="category-link"
                aria-current={selectedCategory?.toLowerCase() === key ? 'page' : undefined}>
                <Icon size={17} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
