import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section className="py-20 sm:py-28" aria-labelledby="not-found-title">
      <p className="mb-5 text-sm font-medium text-muted">404 / Page not found</p>
      <h1 id="not-found-title" className="font-display text-4xl font-semibold tracking-tight sm:text-6xl">
        A different direction.
      </h1>
      <p className="mt-5 max-w-md text-muted">This page doesn’t exist. Head back to explore Eventra.</p>
      <Link to="/" className="mt-8 inline-block border-b border-ink pb-1 text-sm font-semibold">
        Back to explore
      </Link>
    </section>
  );
}
