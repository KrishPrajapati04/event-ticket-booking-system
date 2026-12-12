export default function DiscoveryPage() {
  return (
    <section className="py-12 sm:py-16" aria-labelledby="discovery-title">
      <div aria-hidden="true" className="mb-6 h-0.5 w-10 bg-accent" />
      <h1 id="discovery-title" className="max-w-3xl font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
        Discover events.
      </h1>
      <p className="mt-4 max-w-lg text-base leading-relaxed text-muted">
        Find something worth showing up for.
      </p>
    </section>
  );
}
