import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { renderWithStore } from '../renderWithStore';

const user = { id: 'u1', email: 'u1@test.dev' };

describe('Projects page', () => {
  it('creates a project and shows it in the grid', async () => {
    const u = userEvent.setup();
    renderWithStore(<App />, { seed: { user, projects: [] } });

    // Wait for auth + projects page to load.
    await screen.findByRole('heading', { name: 'Projects' });

    await u.type(
      screen.getByPlaceholderText('e.g. Website Relaunch'),
      'Mobile App',
    );
    await u.click(screen.getByRole('button', { name: 'Create project' }));

    const card = await screen.findByTestId('project-card');
    expect(card).toHaveTextContent('Mobile App');
    expect(card).toHaveTextContent('/mobile-app');
  });

  it('shows an empty state when there are no projects', async () => {
    renderWithStore(<App />, { seed: { user, projects: [] } });
    await waitFor(() =>
      expect(screen.getByText(/create your first one/i)).toBeInTheDocument(),
    );
  });

  it('validates that a project name is required', async () => {
    const u = userEvent.setup();
    renderWithStore(<App />, { seed: { user, projects: [] } });
    await screen.findByRole('heading', { name: 'Projects' });

    await u.click(screen.getByRole('button', { name: 'Create project' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/name is required/i);
  });
});
