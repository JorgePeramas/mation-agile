import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { renderWithStore } from '../renderWithStore';
import type { MemorySeed } from '../../data/memoryStore';
import type { UserStory } from '../../types';

const user = { id: 'u1', email: 'u1@test.dev' };

function story(partial: Partial<UserStory> & Pick<UserStory, 'id' | 'title'>): UserStory {
  return {
    project_id: 'p1',
    sprint_id: null,
    description: null,
    status: 'new',
    points: null,
    position: 0,
    assignee_id: null,
    created_at: '2026-01-01T00:00:00Z',
    ...partial,
  };
}

function seed(stories: UserStory[]): MemorySeed {
  return {
    user,
    projects: [
      {
        id: 'p1',
        name: 'Demo',
        slug: 'demo',
        description: null,
        owner_id: user.id,
        created_at: '2026-01-01T00:00:00Z',
      },
    ],
    stories,
  };
}

describe('Board', () => {
  it('renders seeded stories in their columns', async () => {
    renderWithStore(<App />, {
      seed: seed([
        story({ id: 's1', title: 'Login page', status: 'new' }),
        story({ id: 's2', title: 'Deploy pipeline', status: 'done' }),
      ]),
      route: '/projects/demo',
    });

    await screen.findByTestId('board');
    // Stories arrive after the project → stories async load chain resolves.
    await screen.findByText('Login page');
    const newCol = screen.getByTestId('column-new');
    const doneCol = screen.getByTestId('column-done');
    expect(within(newCol).getByText('Login page')).toBeInTheDocument();
    expect(within(doneCol).getByText('Deploy pipeline')).toBeInTheDocument();
  });

  it('adds a new story to the board and persists it', async () => {
    const u = userEvent.setup();
    const { store } = renderWithStore(<App />, {
      seed: seed([]),
      route: '/projects/demo',
    });

    await screen.findByTestId('board');
    await u.type(screen.getByPlaceholderText('New user story…'), 'Write docs');
    await u.click(screen.getByRole('button', { name: 'Add story' }));

    await waitFor(() => expect(screen.getByText('Write docs')).toBeInTheDocument());
    const persisted = await store.listStories('p1');
    expect(persisted.map((s) => s.title)).toContain('Write docs');
  });

  it('moves a story to the next column via the move button and persists status', async () => {
    const u = userEvent.setup();
    const { store } = renderWithStore(<App />, {
      seed: seed([story({ id: 's1', title: 'Ship it', status: 'new' })]),
      route: '/projects/demo',
    });

    await screen.findByTestId('board');
    const card = await screen.findByTestId('story-card');
    await u.click(within(card).getByRole('button', { name: /Move "Ship it" to Ready/ }));

    await waitFor(() => {
      const readyCol = screen.getByTestId('column-ready');
      expect(within(readyCol).getByText('Ship it')).toBeInTheDocument();
    });

    await waitFor(async () => {
      const [persisted] = await store.listStories('p1');
      expect(persisted.status).toBe('ready');
    });
  });

  it('opens a story dialog and edits its title', async () => {
    const u = userEvent.setup();
    const { store } = renderWithStore(<App />, {
      seed: seed([story({ id: 's1', title: 'Old title', status: 'new' })]),
      route: '/projects/demo',
    });

    await screen.findByTestId('board');
    await u.click(await screen.findByRole('button', { name: 'Old title' }));

    const dialog = await screen.findByRole('dialog');
    const titleInput = within(dialog).getByDisplayValue('Old title');
    await u.clear(titleInput);
    await u.type(titleInput, 'New title');
    await u.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(async () => {
      const [persisted] = await store.listStories('p1');
      expect(persisted.title).toBe('New title');
    });
  });
});
