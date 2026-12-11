export default function DiscoveryPage() {
  return (
    <section className="py-16 sm:py-24 lg:py-32" aria-labelledby="discovery-title">
      <div aria-hidden="true" className="mb-8 h-1 w-12 bg-accent" />
      <h1 id="discovery-title" className="max-w-4xl font-display text-[clamp(3.25rem,8vw,6.5rem)] leading-[1.05] font-semibold tracking-[-0.055em]">
        Discover events.
      </h1>
      <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
        Find something worth showing up for.
      </p>
    </section>
  );
}
