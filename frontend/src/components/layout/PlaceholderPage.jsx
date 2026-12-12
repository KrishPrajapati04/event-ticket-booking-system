import { useId } from 'react';

export default function PlaceholderPage({ title, description, icon, notice }) {
  const Icon = icon;
  const headingId = useId();
  return (
    <section className="py-10 sm:py-12" aria-labelledby={headingId}>
      <div className="border-b border-border pb-6 sm:pb-8">
        <h1 id={headingId} className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{description}</p>
      </div>
      <div className="mt-6 flex min-h-36 items-center gap-5 border-l-2 border-accent bg-surface px-6 py-8">
        <Icon size={26} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
        <p className="max-w-sm text-sm leading-relaxed text-muted">{notice}</p>
      </div>
    </section>
  );
}
