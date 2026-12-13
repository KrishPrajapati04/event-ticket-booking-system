import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readSession, saveSession } from '../lib/auth/session.js';
import App from './App.jsx';

const loginHeading = /welcome back|sign in|log in/i;
const eventHeading = /discover events|upcoming events|^events$/i;
const adminHeading = /^(manage events|event management|admin(?:istration)?(?: dashboard| events)?)$/i;
const adminLink = /^(admin|manage events)$/i;
const logoutButton = /^(log out|sign out)$/i;

function createSession(role = 'USER') {
  const session = {
    token: `test-only-routing-${role.toLowerCase()}-token`,
    user: {
      id: '507f1f77bcf86cd799439011',
      name: `${role} Routing User`,
      email: 'routing@example.com',
      role
    }
  };
  saveSession(session);
  return session;
}

function RouteObserver() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output aria-label="Current route">{location.pathname}</output>
      <button type="button" onClick={() => navigate(-1)}>Back in history</button>
    </>
  );
}

function renderApp(entries = ['/']) {
  return render(
    <MemoryRouter initialEntries={entries}>
      <App />
      <RouteObserver />
    </MemoryRouter>
  );
}

async function expectPath(path) {
  await waitFor(() => expect(screen.getByLabelText('Current route').textContent).toBe(path));
}

function mainNavigation() {
  return within(screen.getByRole('navigation', { name: 'Main navigation' }));
}

function mockMobileViewport() {
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('matchMedia', vi.fn(query => ({
    matches: query.includes('max-width') || query.includes('width <'),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  })));
}

function openMobileNavigation() {
  const toggle = screen.getByRole('button', { name: /menu|navigation/i });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const navigation = screen.getByRole('navigation', { name: 'Mobile navigation' });
  expect(navigation).toBeVisible();
  expect(navigation.id).not.toBe('');
  expect(toggle).toHaveAttribute('aria-controls', navigation.id);
  return { toggle, navigation: within(navigation) };
}

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async input => {
    const path = new URL(typeof input === 'string' ? input : input.url).pathname;
    if (path === '/api/events') return Response.json({ events: [] });
    if (path === '/api/bookings/me') return Response.json({ bookings: [] });
    throw new Error(`Unexpected mocked routing request: ${path}`);
  }));
});

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('Protected routes', () => {
  it('redirects a restored ADMIN session from the shared login page to the admin workspace', async () => {
    createSession('ADMIN');
    renderApp(['/login']);
    await expectPath('/admin');
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument();
  });

  it('redirects a restored USER session from login to the customer homepage', async () => {
    createSession('USER');
    renderApp(['/login']);
    await expectPath('/');
    expect(await screen.findByRole('heading', { name: 'Life happens live.' })).toBeVisible();
  });

  it.each(['/events', '/bookings', '/admin/events'])(
    'redirects an unauthenticated visit to %s to login', async path => {
      renderApp([path]);

      await expectPath('/login');
      expect(screen.getByRole('heading', { level: 1, name: loginHeading })).toBeVisible();
      expect(screen.queryByRole('heading', { level: 1, name: adminHeading })).not.toBeInTheDocument();
      expect(readSession()).toBeNull();
      expect(fetch).not.toHaveBeenCalled();
    }
  );

  it.each(['USER', 'ADMIN'])('allows a signed-in %s to access events', async role => {
    const session = createSession(role);
    renderApp(['/events']);

    await expectPath('/events');
    expect(await screen.findByRole('heading', { level: 1, name: eventHeading })).toBeVisible();
    expect(screen.queryByRole('heading', { level: 1, name: loginHeading })).not.toBeInTheDocument();
    expect(readSession()).toEqual(session);
  });

  it('rejects a USER opening an admin URL directly without clearing their session', async () => {
    const session = createSession();
    renderApp(['/admin/events']);

    expect(await screen.findByRole('heading', {
      level: 1, name: /access denied|not authori[sz]ed|forbidden/i
    })).toBeVisible();
    expect(screen.queryByRole('heading', { level: 1, name: adminHeading })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Admin navigation' })).not.toBeInTheDocument();
    expect(readSession()).toEqual(session);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('allows an ADMIN to open the admin event route directly', async () => {
    const session = createSession('ADMIN');
    renderApp(['/admin/events']);

    await expectPath('/admin/events');
    expect(await screen.findByRole('heading', { level: 1, name: adminHeading })).toBeVisible();
    expect(screen.queryByRole('heading', { level: 1, name: /access denied|forbidden/i })).not.toBeInTheDocument();
    expect(readSession()).toEqual(session);
  });

  it('restores a session before resolving a protected booking route after remount', async () => {
    const session = createSession();
    const firstMount = renderApp();
    expect(screen.getByRole('button', { name: logoutButton })).toBeVisible();
    firstMount.unmount();

    renderApp(['/bookings']);

    await expectPath('/bookings');
    expect(await screen.findByRole('heading', { level: 1, name: /my bookings/i })).toBeVisible();
    expect(mainNavigation().getByRole('link', { name: /^my bookings$/i }))
      .toHaveAttribute('aria-current', 'page');
    expect(readSession()).toEqual(session);
  });

  it('redirects to login when a protected route starts with a malformed stored session', async () => {
    sessionStorage.setItem('eventra.session', '{broken JSON');
    renderApp(['/events']);

    await expectPath('/login');
    expect(screen.getByRole('heading', { level: 1, name: loginHeading })).toBeVisible();
    expect(readSession()).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('navigates to login on logout and cannot reopen protected content through browser history', async () => {
    createSession('ADMIN');
    renderApp(['/events', '/admin/events']);
    expect(await screen.findByRole('heading', { level: 1, name: adminHeading })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await expectPath('/login');
    expect(readSession()).toBeNull();
    expect(screen.queryByRole('heading', { level: 1, name: adminHeading })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back in history' }));
    await waitFor(() => {
      expect(screen.getByLabelText('Current route').textContent).toBe('/login');
      expect(screen.getByRole('heading', { level: 1, name: loginHeading })).toBeVisible();
    });
    expect(readSession()).toBeNull();
  });
});

describe('Role-aware application navigation', () => {
  it('offers sign-in without exposing member or admin links to a guest', () => {
    renderApp();

    expect(mainNavigation().getByRole('link', { name: /sign in|log in/i })).toHaveAttribute('href', '/login');
    expect(mainNavigation().queryByRole('link', { name: /^my bookings$/i })).not.toBeInTheDocument();
    expect(mainNavigation().queryByRole('link', { name: adminLink })).not.toBeInTheDocument();
    expect(mainNavigation().queryByRole('button', { name: logoutButton })).not.toBeInTheDocument();
  });

  it.each(['USER', 'ADMIN'])('shows only appropriate navigation links for a %s', role => {
    createSession(role);
    renderApp();

    expect(mainNavigation().getByRole('link', { name: /^events$/i })).toHaveAttribute('href', '/events');
    expect(mainNavigation().getByRole('link', { name: /^my bookings$/i })).toHaveAttribute('href', '/bookings');
    expect(mainNavigation().getByRole('button', { name: logoutButton })).toBeVisible();
    expect(mainNavigation().queryByRole('link', { name: /sign in|log in/i })).not.toBeInTheDocument();
    if (role === 'ADMIN') {
      expect(mainNavigation().getByRole('link', { name: adminLink })).toHaveAttribute('href', '/admin/events');
    } else {
      expect(mainNavigation().queryByRole('link', { name: adminLink })).not.toBeInTheDocument();
    }
  });

  it.each(['USER', 'ADMIN'])('keeps unknown routes accessible as a 404 for a signed-in %s', async role => {
    const session = createSession(role);
    renderApp(['/unknown-member-route']);

    await expectPath('/unknown-member-route');
    expect(screen.getByRole('heading', { level: 1, name: 'A different direction.' })).toBeVisible();
    expect(readSession()).toEqual(session);
    fireEvent.click(screen.getByRole('link', { name: 'Back to explore' }));
    await expectPath('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Life happens live.' })).toBeVisible();
    expect(readSession()).toEqual(session);
  });
});

describe('Mobile navigation interactions', () => {
  beforeEach(mockMobileViewport);

  it('opens and closes navigation with the accessible menu control', () => {
    createSession();
    renderApp();
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();

    const { toggle } = openMobileNavigation();
    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
  });

  it('dismisses navigation with Escape and restores focus to its control', () => {
    createSession();
    renderApp();
    const { toggle, navigation } = openMobileNavigation();
    const focusedLink = navigation.getByRole('link', { name: /^events$/i });
    focusedLink.focus();

    fireEvent.keyDown(focusedLink, { key: 'Escape' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
  });

  it.each(['USER', 'ADMIN'])('offers role-aware mobile links and closes after a %s navigates', async role => {
    createSession(role);
    renderApp();
    const { toggle, navigation } = openMobileNavigation();
    expect(navigation.getByRole('link', { name: /^events$/i })).toHaveAttribute('href', '/events');
    if (role === 'ADMIN') {
      expect(navigation.getByRole('link', { name: adminLink })).toHaveAttribute('href', '/admin/events');
    } else {
      expect(navigation.queryByRole('link', { name: adminLink })).not.toBeInTheDocument();
    }

    fireEvent.click(navigation.getByRole('link', { name: /^my bookings$/i }));

    await expectPath('/bookings');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
  });

  it('logs out from the mobile menu and closes it before showing login', async () => {
    createSession('ADMIN');
    renderApp();
    const { navigation } = openMobileNavigation();

    fireEvent.click(navigation.getByRole('button', { name: logoutButton }));

    await expectPath('/login');
    expect(readSession()).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: loginHeading })).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: adminLink })).not.toBeInTheDocument();
  });
});
