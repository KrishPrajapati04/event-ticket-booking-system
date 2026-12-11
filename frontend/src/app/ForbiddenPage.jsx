import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

export default function ForbiddenPage() {
  return (
    <section className="max-w-2xl py-20 sm:py-28" aria-labelledby="forbidden-title">
      <p className="mb-5 text-xs font-medium tracking-[0.15em] text-muted uppercase">403 / Restricted access</p>
      <h1 id="forbidden-title" className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">Access denied</h1>
      <p className="mt-5 max-w-md leading-relaxed text-muted">This area is reserved for administrators. You can still explore events and manage your own bookings.</p>
      <Link to="/events" className="mt-8 inline-flex min-h-11 items-center gap-3 border-b border-ink text-sm font-semibold transition-colors hover:text-accent-strong">
        Explore events <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </section>
  );
}
