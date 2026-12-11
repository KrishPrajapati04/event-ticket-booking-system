import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';

import AppNavbar from './AppNavbar.jsx';

export default function AppShell() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <AppNavbar />
      <main ref={mainRef} id="main-content" tabIndex={-1} className="page-container flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border">
        <div className="page-container flex flex-wrap items-center justify-between gap-3 py-6 text-xs text-muted">
          <span className="font-display text-sm font-semibold text-ink">Eventra</span>
          <span>Event discovery &amp; ticket booking</span>
        </div>
      </footer>
    </div>
  );
}
