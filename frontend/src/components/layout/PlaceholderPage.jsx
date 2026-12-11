import { useId } from 'react';

export default function PlaceholderPage({ title, description, icon, notice }) {
  const Icon = icon;
  const headingId = useId();
  return (
    <section className="py-12 sm:py-20" aria-labelledby={headingId}>
      <div className="border-b border-border pb-8 sm:pb-10">
        <h1 id={headingId} className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{description}</p>
      </div>
      <div className="mt-8 flex min-h-56 flex-col items-center justify-center gap-5 border border-border bg-surface px-6 py-12 text-center sm:mt-10">
        <Icon size={28} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
        <p className="max-w-sm text-sm leading-relaxed text-muted">{notice}</p>
      </div>
    </section>
  );
}
