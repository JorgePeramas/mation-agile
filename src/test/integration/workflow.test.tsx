import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../App';
import { renderWithStore } from '../renderWithStore';
import type { MemorySeed } from '../../data/memoryStore';

const user = { id: 'u1', email: 'u1@test.dev' };

const baseSeed: MemorySeed = {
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
};

describe('Issues workflow', () => {
  it('reports an issue and updates its status', async () => {
    const u = userEvent.setup();
    const { store } = renderWithStore(<App />, {
      seed: baseSeed,
      route: '/projects/demo',
    });

    await screen.findByTestId('board');
    await u.click(screen.getByRole('tab', { name: 'Issues' }));

    await u.type(screen.getByPlaceholderText('Report an issue…'), 'Crash on save');
    await u.click(screen.getByRole('button', { name: 'Add issue' }));

    const row = await screen.findByTestId('issue-row');
    expect(row).toHaveTextContent('Crash on save');

    await u.selectOptions(
      within(row).getByRole('combobox', { name: /Status for Crash on save/ }),
      'closed',
    );

    await waitFor(async () => {
      const [issue] = await store.listIssues('p1');
      expect(issue.status).toBe('closed');
    });
  });
});

describe('Backlog & sprint workflow', () => {
  it('creates a sprint and moves a backlog story into it', async () => {
    const u = userEvent.setup();
    const { store } = renderWithStore(<App />, {
      seed: {
        ...baseSeed,
        stories: [
          {
            id: 's1',
            project_id: 'p1',
            sprint_id: null,
            title: 'Backlog item',
            description: null,
            status: 'new',
            points: 3,
            position: 0,
            assignee_id: null,
            created_at: '2026-01-01T00:00:00Z',
          },
        ],
      },
      route: '/projects/demo',
    });

    await screen.findByTestId('board');
    await u.click(screen.getByRole('tab', { name: 'Backlog & Sprints' }));

    // The story starts in the backlog.
    expect(await screen.findByTestId('backlog-item')).toHaveTextContent('Backlog item');

    // Create a sprint.
    await u.type(screen.getByLabelText('Sprint name'), 'Sprint 1');
    await u.click(screen.getByRole('button', { name: 'Create sprint' }));
    const sprintCard = await screen.findByTestId('sprint-card');
    expect(sprintCard).toHaveTextContent('Sprint 1');

    // Assign the backlog story to the sprint.
    const backlogItem = screen.getByTestId('backlog-item');
    await u.selectOptions(
      within(backlogItem).getByRole('combobox', { name: /Assign Backlog item/ }),
      'Sprint 1',
    );

    await waitFor(async () => {
      const [s] = await store.listStories('p1');
      expect(s.sprint_id).not.toBeNull();
    });
  });
});
