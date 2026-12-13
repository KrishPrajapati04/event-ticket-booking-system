import { CalendarDays, LayoutDashboard, LogOut, Menu, Plus, Ticket, X } from 'lucide-react';
import { createElement, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';

import { useAuth } from '../../auth/context/useAuth.js';
import { useScrolled } from '../../../components/layout/useScrolled.js';

const links = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/events', label: 'Manage events', icon: CalendarDays },
  { to: '/admin/events/new', label: 'Create event', icon: Plus }
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolled();
  const mobileMenu = useRef(null);
  const menuToggle = useRef(null);
  useEffect(() => {
    if (!menuOpen) return;
    const element = mobileMenu.current;
    element.querySelector('button')?.focus();
    const handleKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); setMenuOpen(false); menuToggle.current?.focus(); }
      if (event.key !== 'Tab') return;
      const controls = [...element.querySelectorAll('button, a[href]')];
      if (document.activeElement === (event.shiftKey ? controls[0] : controls.at(-1))) {
        event.preventDefault(); (event.shiftKey ? controls.at(-1) : controls[0]).focus();
      }
    };
    element.addEventListener('keydown', handleKey);
    return () => element.removeEventListener('keydown', handleKey);
  }, [menuOpen]);
  const path = location.pathname.replace(/\/$/, '');
  const current = links.find(link => path === link.to)?.label ?? (path.endsWith('/edit') ? 'Edit event' : 'View event');

  function signOut() {
    logout();
    navigate('/login', { replace: true });
  }

  function sidebar(mobile = false) {
    return <>
      <div className="flex items-center gap-3 border-b border-border-on-dark px-5 py-3">
        <span className="grid size-9 place-items-center rounded-sm bg-accent"><Ticket size={20} aria-hidden="true" /></span>
        <span className="font-display text-xl font-bold">Eventra<span className="text-sky">.</span></span>
      </div>
      <div className="border-b border-border-on-dark px-5 py-5">
        <p className="truncate font-semibold">{user.name}</p>
        <p className="mt-1 text-xs text-muted-on-dark">Administrator</p>
      </div>
      <nav aria-label={mobile ? 'Admin mobile navigation' : 'Admin navigation'} className="space-y-1 p-3">
        {links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end || path === '/admin/events/new'}
          onClick={() => setMenuOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-sm px-3 text-sm font-medium ${isActive ? 'bg-deep text-on-dark' : 'text-muted-on-dark hover:bg-deep/70 hover:text-on-dark'}`}>
          {createElement(Icon, { size: 18, 'aria-hidden': true })}{label}
        </NavLink>)}
      </nav>
      <button type="button" onClick={signOut} className="mt-auto flex min-h-12 items-center gap-3 border-t border-border-on-dark px-6 text-sm font-medium text-muted-on-dark hover:text-on-dark">
        <LogOut size={18} aria-hidden="true" /> Sign out
      </button>
    </>;
  }

  return <div className="admin-workspace min-h-dvh bg-canvas text-ink">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-midnight text-on-dark lg:flex">{sidebar()}</aside>
    {menuOpen && <div ref={mobileMenu} className="fixed inset-0 z-40 overflow-y-auto bg-midnight text-on-dark lg:hidden">
      <div className="flex justify-end p-3"><button type="button" onClick={() => { setMenuOpen(false); menuToggle.current?.focus(); }} aria-label="Close admin navigation" className="grid size-11 place-items-center"><X /></button></div>
      <div className="flex h-[calc(100%-3.5rem)] flex-col">{sidebar(true)}</div>
    </div>}
    <div className="min-h-dvh lg:pl-64">
      <header className={`sticky top-0 z-20 flex min-h-16 items-center justify-between border-b border-border bg-surface px-4 transition-shadow duration-150 sm:px-7 ${scrolled ? 'shadow-md' : ''}`}>
        <div className="flex items-center gap-3">
          <button ref={menuToggle} type="button" aria-label="Open admin navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="grid size-11 place-items-center lg:hidden"><Menu /></button>
          <p className="text-sm text-muted"><Link to="/admin" className="hover:text-accent-strong">Admin</Link><span aria-hidden="true"> / </span>{(current === 'Edit event' || current === 'View event') && <><Link to="/admin/events" className="hover:underline">Manage events</Link> / </>}<span aria-current="page" className="font-semibold text-ink">{current}</span></p>
        </div>
      </header>
      <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-7 sm:py-8"><Outlet /></main>
    </div>
  </div>;
}
