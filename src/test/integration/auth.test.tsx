import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { renderWithStore } from '../renderWithStore';

describe('Authentication', () => {
  it('redirects an anonymous visitor to the login page', async () => {
    renderWithStore(<App />, { seed: { user: null }, route: '/' });
    await waitFor(() =>
      expect(screen.getByText(/cross-functional agile teams/i)).toBeInTheDocument(),
    );
  });

  it('signs in and lands on the projects page', async () => {
    const u = userEvent.setup();
    renderWithStore(<App />, { seed: { user: null }, route: '/login' });

    await screen.findByText(/cross-functional agile teams/i);
    await u.type(screen.getByLabelText('Email'), 'new@user.dev');
    await u.type(screen.getByLabelText('Password'), 'secret123');
    await u.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument(),
    );
  });
});
