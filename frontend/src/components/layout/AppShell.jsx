import { Ticket } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';

import { useAuth } from '../../features/auth/context/useAuth.js';

export default function AppShell() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="border-b border-border">
        <div className="page-container flex min-h-20 items-center justify-between gap-6">
          <Link to="/" aria-label="Eventra home" className="inline-flex items-center gap-2.5">
            <Ticket aria-hidden="true" className="size-6 text-accent" strokeWidth={1.8} />
            <span className="font-display text-2xl font-bold tracking-tight">Eventra<span className="text-accent">.</span></span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-5 sm:gap-8">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-medium transition-colors ${isActive ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'}`}
            >
              Explore
            </NavLink>
            {user ? (
              <>
                <span className="hidden max-w-40 truncate text-sm text-muted sm:inline">{user.name}</span>
                <button type="button" onClick={handleLogout} className="min-h-11 text-sm font-medium transition-colors hover:text-accent-strong">
                  Log out
                </button>
              </>
            ) : !isAuthPage && (
              <Link to="/login" className="inline-flex min-h-11 items-center text-sm font-medium transition-colors hover:text-accent-strong">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="page-container flex-1">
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
