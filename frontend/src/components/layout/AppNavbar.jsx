import { Menu, Ticket, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../features/auth/context/useAuth.js';
import { useScrolled } from './useScrolled.js';

function NavigationItems({ user, isAuthPage, mobile = false, onNavigate, onLogout }) {
  const links = [
    { to: '/', label: 'Explore' },
    { to: '/events', label: 'Events' },
    ...(user ? [{ to: '/bookings', label: 'My Bookings' }] : []),
    ...(user?.role === 'ADMIN' ? [{ to: '/admin/events', label: 'Admin' }] : [])
  ];
  return (
    <>
      {links.map(({ to, label }) => (
        <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}
          className={({ isActive }) => `flex min-h-11 items-center text-sm font-medium transition-colors ${mobile ? 'border-l-2 px-4' : 'border-b-2 px-1'} ${isActive ? 'border-sky text-on-dark' : 'border-transparent text-muted-on-dark hover:text-on-dark'}`}>
          {label}
        </NavLink>
      ))}
      {user ? (
        <div className={mobile ? 'mt-3 border-t border-border-on-dark px-4 pt-4' : 'flex items-center gap-3 border-l border-border-on-dark pl-6'}>
          <span className={`block truncate text-sm text-muted-on-dark ${mobile ? 'mb-1' : 'max-w-36'}`}>{user.name}</span>
          <button type="button" onClick={onLogout} className="min-h-11 text-sm font-medium text-on-dark transition-colors hover:text-sky">Sign out</button>
        </div>
      ) : !isAuthPage && (
        <Link to="/login" onClick={onNavigate} className={`flex min-h-11 items-center text-sm font-semibold text-on-dark transition-colors ${mobile ? 'px-4 hover:text-sky' : 'rounded-lg bg-accent px-5 hover:bg-accent-strong'}`}>Sign in</Link>
      )}
    </>
  );
}

export default function AppNavbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);
  const headerRef = useRef(null);
  const menuId = useId();
  const scrolled = useScrolled();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  function closeMenu() { setMenuOpen(false); }

  function handleLogout() {
    closeMenu();
    logout();
    navigate('/login', { replace: true });
  }

  useEffect(() => {
    if (!menuOpen) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    }
    function handlePointerDown(event) {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [menuOpen]);

  const navigationProps = { user, isAuthPage, onNavigate: closeMenu, onLogout: handleLogout };
  return (
    <header ref={headerRef} className={`site-header sticky top-0 z-30 border-b border-border-on-dark bg-midnight text-on-dark transition-shadow duration-150 ${scrolled ? 'shadow-md' : ''}`}>
      <div className="page-container flex min-h-18 items-center justify-between gap-6">
        <Link to="/" onClick={closeMenu} aria-label="Eventra home" className="inline-flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-sm bg-accent"><Ticket aria-hidden="true" className="size-5 text-on-dark" strokeWidth={1.8} /></span>
          <span className="font-display text-[1.375rem] font-bold tracking-tight">Eventra<span className="text-sky">.</span></span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-5 lg:flex xl:gap-8">
          <NavigationItems {...navigationProps} />
        </nav>
        <button ref={toggleRef} type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(open => !open)}
          className="flex size-11 items-center justify-center rounded-sm border border-border-on-dark bg-deep text-on-dark transition-colors hover:border-sky lg:hidden">
          {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
      <nav id={menuId} hidden={!menuOpen} aria-label="Mobile navigation" className="border-t border-border-on-dark bg-deep lg:hidden">
        <div className="page-container py-4"><NavigationItems {...navigationProps} mobile /></div>
      </nav>
    </header>
  );
}
