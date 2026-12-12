import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import App from './App.jsx';

describe('Eventra application', () => {
  it('renders the application shell and discovery route', () => {
    render(<MemoryRouter><App /></MemoryRouter>);

    expect(screen.getByRole('link', { name: 'Eventra home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1, name: 'Life happens live.' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main-content');
  });

  it('offers a route back to explore for an unknown URL', () => {
    render(<MemoryRouter initialEntries={['/unknown-page']}><App /></MemoryRouter>);

    expect(screen.getByRole('heading', { level: 1, name: 'A different direction.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to explore' })).toHaveAttribute('href', '/');
  });
});
