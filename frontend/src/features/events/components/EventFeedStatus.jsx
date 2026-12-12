import { CalendarDays, RotateCw } from 'lucide-react';

export default function EventFeedStatus({ status, retry, emptyMessage = 'No upcoming events right now.', announceLoading = true }) {
  if (status === 'loading') {
    return (
      <div role={announceLoading ? 'status' : undefined} aria-hidden={announceLoading ? undefined : 'true'}>
        {announceLoading && <p className="sr-only">Loading upcoming events</p>}
        <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(index => (
            <div key={index} className="overflow-hidden rounded-lg border border-border bg-surface">
              <div className="aspect-[16/10] bg-border/65" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-3/5 rounded bg-border/65" />
                <div className="h-3 w-2/5 rounded bg-border/65" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface p-5 sm:p-6">
        <div role="alert">
          <p className="font-display text-lg font-bold">Could not load events</p>
          <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
        </div>
        <button type="button" onClick={retry} className="button-primary">
          <RotateCw size={16} aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface p-6">
      <CalendarDays size={21} className="shrink-0 text-accent-strong" aria-hidden="true" />
      <p className="text-sm text-muted">{emptyMessage}</p>
    </div>
  );
}
