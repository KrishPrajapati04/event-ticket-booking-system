import { useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';

import AppNavbar from './AppNavbar.jsx';
import AppFooter from './AppFooter.jsx';

export default function AppShell() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <AppNavbar />
      <main ref={mainRef} id="main-content" tabIndex={-1} className="page-container flex-1">
        <Outlet />
      </main>
      <AppFooter />
    </div>
  );
}
