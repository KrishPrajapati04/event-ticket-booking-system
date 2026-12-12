import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useId, useState } from 'react';

import { getEventCategory } from '../eventCategories.js';
import { dateInputValue, filterLabels, readEventFilters, validateEventFilters } from '../eventFilters.js';

const advancedFields = ['category', 'startDate', 'endDate', 'minPrice', 'maxPrice'];

export default function EventFilters({ filters, events, onApply, onReset }) {
  const id = useId();
  const [draft, setDraft] = useState(filters);
  const [errors, setErrors] = useState(() => validateEventFilters(filters));
  const [expanded, setExpanded] = useState(() => advancedFields.some(key => filters[key] !== undefined));
  const categories = new Map();
  for (const category of [draft.category, ...events.map(event => event.category)]) {
    const value = category?.trim();
    if (value && !categories.has(value.toLowerCase())) categories.set(value.toLowerCase(), value);
  }

  function field(key) {
    const isDate = key === 'startDate' || key === 'endDate';
    const isPrice = key === 'minPrice' || key === 'maxPrice';
    const props = {
      id: `${id}-${key}`, name: key, className: 'filter-input',
      value: isDate ? dateInputValue(draft[key]) : draft[key] ?? '',
      onChange: change => setDraft(previous => ({ ...previous, [key]: change.target.value })),
      'aria-invalid': Boolean(errors[key]),
      'aria-describedby': errors[key] ? `${id}-errors` : isDate ? `${id}-dates` : undefined
    };
    return (
      <div className="min-w-0 space-y-1.5" key={key}>
        <label htmlFor={props.id} className="block text-xs font-semibold text-muted">{filterLabels[key]}</label>
        {key === 'category' ? (
          <select {...props}>
            <option value="">All categories</option>
            {[...categories.values()].map(category => <option key={category} value={category}>{getEventCategory(category).label}</option>)}
          </select>
        ) : (
          <input {...props} type={isDate ? 'date' : isPrice ? 'number' : 'text'}
            {...(isPrice ? { min: '0', step: 'any', inputMode: 'decimal', placeholder: 'Any price' } : {})}
            {...(key === 'name' ? { placeholder: 'Search live experiences' } : {})}
            {...(key === 'venue' ? { placeholder: 'Venue or city' } : {})} />
        )}
      </div>
    );
  }

  function submit(event) {
    event.preventDefault();
    const next = readEventFilters(new URLSearchParams(draft));
    const validation = validateEventFilters(next);
    setErrors(validation);
    if (Object.keys(validation).length) {
      setExpanded(true);
      return;
    }
    onApply(next);
  }

  function reset() {
    setDraft({});
    setErrors({});
    setExpanded(false);
    onReset();
  }

  return (
    <form aria-label="Event search and filters" noValidate onSubmit={submit} className="space-y-2.5 rounded-lg border border-border bg-surface p-3 sm:space-y-3 sm:p-4">
      <div className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]">
        {field('name')}
        {field('venue')}
        <button type="submit" className="button-primary min-h-11 sm:col-span-2 lg:col-span-1">
          <Search size={17} aria-hidden="true" /> Search events
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <button type="button" aria-expanded={expanded} aria-controls={`${id}-advanced`} onClick={() => setExpanded(value => !value)}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-strong hover:underline">
          <SlidersHorizontal size={16} aria-hidden="true" /> Advanced filters
          <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
        <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink">
          <RotateCcw size={15} aria-hidden="true" /> Reset filters
        </button>
      </div>
      <div id={`${id}-advanced`} hidden={!expanded}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))]">
          {field('category')}
          <fieldset className="grid min-w-0 grid-cols-2 gap-2 border-0 p-0 sm:col-span-2 lg:col-span-2">
            <legend className="sr-only">Date range</legend>{field('startDate')}{field('endDate')}
          </fieldset>
          <fieldset className="grid min-w-0 grid-cols-2 gap-2 border-0 p-0 sm:col-span-2 lg:col-span-2">
            <legend className="sr-only">Price range</legend>{field('minPrice')}{field('maxPrice')}
          </fieldset>
        </div>
        <p id={`${id}-dates`} className="mt-3 text-xs text-muted">Selected dates include the entire day in your local time zone.</p>
      </div>
      {Object.keys(errors).length > 0 && (
        <div id={`${id}-errors`} role="alert" className="border-l-2 border-danger pl-3 text-sm text-danger">
          {Object.entries(errors).map(([key, message]) => <p key={key}>{message}</p>)}
        </div>
      )}
    </form>
  );
}
