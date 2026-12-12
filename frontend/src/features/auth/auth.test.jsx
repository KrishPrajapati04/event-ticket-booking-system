import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from '../../app/App.jsx';
import { API_BASE_URL } from '../../config/env.js';

const user = {
  id: '507f1f77bcf86cd799439011',
  name: 'Alex Morgan',
  email: 'alex@example.com',
  role: 'USER'
};
const password = 'TestOnlyPassword123!';
const token = 'test-only-bearer-token';
const loginButtonName = /^(log in|sign in)$/i;
const registerButtonName = /^(create account|create an account|register|sign up)$/i;
const logoutButtonName = /^(log out|sign out)$/i;
const clientModules = import.meta.glob('../../lib/api/client.js');
let fetchMock;

function RouteLocation() {
  return <output aria-label="Current route">{useLocation().pathname}</output>;
}

function renderApp(path = '/login') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <RouteLocation />
    </MemoryRouter>
  );
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function fields() {
  return {
    email: screen.getByRole('textbox', { name: /^email( address)?$/i }),
    password: screen.getByLabelText(/^password$/i)
  };
}

function fillForm(kind, overrides = {}) {
  const values = { name: user.name, email: user.email, password, ...overrides };
  const inputs = fields();
  if (kind === 'register') {
    fireEvent.change(screen.getByRole('textbox', { name: /^(full )?name$/i }), {
      target: { value: values.name }
    });
  }
  fireEvent.change(inputs.email, { target: { value: values.email } });
  fireEvent.change(inputs.password, { target: { value: values.password } });
}

function submitButton(kind) {
  return screen.getByRole('button', {
    name: kind === 'login' ? loginButtonName : registerButtonName
  });
}

async function expectRoute(path) {
  await waitFor(() => expect(screen.getByLabelText('Current route')).toHaveTextContent(new RegExp(`^${path}$`)));
}

async function requestDetails(callIndex = 0) {
  const [input, options = {}] = fetchMock.mock.calls[callIndex];
  const request = new Request(input, options);
  return {
    url: request.url,
    method: request.method,
    headers: request.headers,
    body: request.method === 'GET' ? undefined : await request.json()
  };
}

function storedBrowserState() {
  return JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } });
}

async function logIn() {
  fetchMock.mockResolvedValueOnce(jsonResponse({ token, user }));
  fillForm('login');
  fireEvent.click(submitButton('login'));
  await expectRoute('/');
  expect(await screen.findByRole('button', { name: logoutButtonName })).toBeEnabled();
}

async function requestMyBookings() {
  const loadClient = clientModules['../../lib/api/client.js'];
  expect(loadClient, 'The shared API client must expose apiRequest(path, options).').toBeTypeOf('function');
  const { apiRequest } = await loadClient();
  expect(apiRequest).toBeTypeOf('function');
  return apiRequest('/bookings/me');
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  fetchMock = vi.fn().mockRejectedValue(new Error('Unexpected test request'));
  vi.stubGlobal('fetch', (input, options) => {
    const request = new Request(input, options);
    const eventsUrl = `${API_BASE_URL.replace(/\/+$/, '')}/events`;
    if (request.method === 'GET' && request.url === eventsUrl) {
      return Promise.resolve(jsonResponse({ events: [] }));
    }
    return fetchMock(input, options);
  });
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('Authentication forms', () => {
  it('renders an accessible login form and a link to registration', () => {
    renderApp();

    expect(screen.getByRole('heading', { level: 1, name: /log in|sign in|welcome back/i })).toBeVisible();
    expect(fields().email).toHaveAttribute('type', 'email');
    expect(fields().password).toHaveAttribute('type', 'password');
    expect(submitButton('login')).toBeEnabled();
    expect(screen.getByRole('link', { name: /register|sign up|create.*account/i })).toHaveAttribute('href', '/register');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renders an accessible registration form and a link to login', () => {
    renderApp('/register');

    expect(screen.getByRole('heading', { level: 1, name: /register|sign up|create.*account/i })).toBeVisible();
    expect(screen.getByRole('textbox', { name: /^(full )?name$/i })).toBeVisible();
    expect(fields().email).toHaveAttribute('type', 'email');
    expect(fields().password).toHaveAttribute('type', 'password');
    expect(submitButton('register')).toBeEnabled();
    expect(screen.getByRole('link', { name: /log in|sign in/i })).toHaveAttribute('href', '/login');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['login', 'email'], ['login', 'password'],
    ['register', 'name'], ['register', 'email'], ['register', 'password']
  ])('rejects a missing %s %s without making a request', (kind, field) => {
    renderApp(`/${kind}`);
    fillForm(kind, { [field]: '' });
    const input = field === 'name'
      ? screen.getByRole('textbox', { name: /^(full )?name$/i }) : fields()[field];

    fireEvent.click(submitButton(kind));

    expect(input).toBeRequired();
    expect(input).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Current route')).toHaveTextContent(`/${kind}`);
  });

  it.each(['login', 'register'])('rejects an invalid email on %s without making a request', kind => {
    renderApp(`/${kind}`);
    fillForm(kind, { email: 'not-an-email' });

    fireEvent.click(submitButton(kind));

    expect(fields().email).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('registers with the backend contract and navigates to login without authenticating', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ user }, 201));
    renderApp('/register');
    fillForm('register');

    fireEvent.click(submitButton('register'));

    await expectRoute('/login');
    expect(submitButton('login')).toBeEnabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = await requestDetails();
    expect(request.url).toBe(`${API_BASE_URL}/auth/register`);
    expect(request.method).toBe('POST');
    expect(request.headers.get('Content-Type')).toMatch(/application\/json/);
    expect(request.body).toEqual({ name: user.name, email: user.email, password });
    expect(screen.queryByRole('button', { name: logoutButtonName })).not.toBeInTheDocument();
    expect(storedBrowserState()).not.toContain(user.email);
    expect(storedBrowserState()).not.toContain(password);
  });

  it('logs in using the token and public user returned by the backend', async () => {
    renderApp();
    await logIn();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = await requestDetails();
    expect(request.url).toBe(`${API_BASE_URL}/auth/login`);
    expect(request.method).toBe('POST');
    expect(request.headers.get('Content-Type')).toMatch(/application\/json/);
    expect(request.body).toEqual({ email: user.email, password });
    expect(storedBrowserState()).toContain(token);
    expect(storedBrowserState()).toContain(user.email);
    expect(storedBrowserState()).not.toContain(password);
  });

  it.each([
    ['login', 401, 'Invalid email or password.'],
    ['register', 409, 'Email is already registered.']
  ])('displays the backend error on %s without establishing a session', async (kind, status, message) => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message }, status));
    renderApp(`/${kind}`);
    fillForm(kind);

    fireEvent.click(submitButton(kind));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(submitButton(kind)).toBeEnabled();
    expect(fields().email).toHaveValue(user.email);
    await expectRoute(`/${kind}`);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storedBrowserState()).not.toContain(token);
    expect(storedBrowserState()).not.toContain(password);
  });

  it.each(['login', 'register'])('shows a recoverable network error on %s', async kind => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    renderApp(`/${kind}`);
    fillForm(kind);

    fireEvent.click(submitButton(kind));

    expect(await screen.findByRole('alert')).toHaveTextContent(/network|connect|reach|try again|unable/i);
    expect(submitButton(kind)).toBeEnabled();
    await expectRoute(`/${kind}`);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storedBrowserState()).not.toContain(token);
  });

  it.each(['login', 'register'])('shows %s progress and prevents duplicate form submissions', async kind => {
    let resolveRequest;
    fetchMock.mockReturnValueOnce(new Promise(resolve => { resolveRequest = resolve; }));
    renderApp(`/${kind}`);
    fillForm(kind);
    const button = submitButton(kind);
    fireEvent.click(button);

    try {
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent(/signing|logging|creating|registering|please wait/i);
      fireEvent.click(button);
      fireEvent.submit(button.closest('form'));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => {
        resolveRequest(jsonResponse(kind === 'login' ? { token, user } : { user }, kind === 'login' ? 200 : 201));
      });
    }
    await expectRoute(kind === 'login' ? '/' : '/login');
  });
});

describe('Session lifecycle and authenticated requests', () => {
  it('restores a saved session when the application mounts again after a refresh', async () => {
    const firstMount = renderApp();
    await logIn();
    expect(storedBrowserState()).toContain(token);
    expect(storedBrowserState()).toContain(user.email);

    firstMount.unmount();
    renderApp('/');

    expect(await screen.findByRole('button', { name: logoutButtonName })).toBeEnabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storedBrowserState()).not.toContain(password);
  });

  it('logs out, removes persisted authentication, and stays signed out after remounting', async () => {
    const firstMount = renderApp();
    await logIn();

    fireEvent.click(screen.getByRole('button', { name: logoutButtonName }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: logoutButtonName })).not.toBeInTheDocument();
      expect(storedBrowserState()).not.toContain(token);
      expect(storedBrowserState()).not.toContain(user.email);
    });
    firstMount.unmount();
    renderApp('/');
    expect(screen.queryByRole('button', { name: logoutButtonName })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: loginButtonName })).toBeVisible();
  });

  it('attaches the saved Bearer token to authenticated API requests', async () => {
    renderApp();
    await logIn();
    fetchMock.mockResolvedValueOnce(jsonResponse({ bookings: [] }));

    await expect(requestMyBookings()).resolves.toEqual({ bookings: [] });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const request = await requestDetails(1);
    expect(request.url).toBe(`${API_BASE_URL}/bookings/me`);
    expect(request.method).toBe('GET');
    expect(request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  });

  it('clears an invalid session after an authenticated API request returns HTTP 401', async () => {
    const firstMount = renderApp();
    await logIn();
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Authentication required.' }, 401));

    await act(async () => {
      await expect(requestMyBookings()).rejects.toMatchObject({ message: 'Authentication required.' });
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((await requestDetails(1)).headers.get('Authorization')).toBe(`Bearer ${token}`);
    expect(screen.queryByRole('button', { name: logoutButtonName })).not.toBeInTheDocument();
    expect(storedBrowserState()).not.toContain(token);
    expect(storedBrowserState()).not.toContain(user.email);
    firstMount.unmount();
    renderApp('/');
    expect(screen.getByRole('link', { name: loginButtonName })).toBeVisible();
    expect(screen.queryByRole('button', { name: logoutButtonName })).not.toBeInTheDocument();
  });
});
