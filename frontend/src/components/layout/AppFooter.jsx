import { Ticket } from 'lucide-react';

export default function AppFooter() {
  return (
    <footer className="site-footer border-t border-border-on-dark bg-midnight text-on-dark">
      <div className="page-container flex flex-col justify-between gap-5 py-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="flex items-center gap-3">
          <Ticket size={21} aria-hidden="true" className="text-sky" strokeWidth={1.7} />
          <div>
            <span className="font-display text-lg font-bold tracking-tight">Eventra.</span>
            <p className="mt-0.5 text-xs text-muted-on-dark">Event discovery &amp; ticket booking</p>
          </div>
        </div>
        <p className="text-xs text-muted-on-dark sm:text-right">&copy; {new Date().getFullYear()} Eventra</p>
      </div>
    </footer>
  );
}
