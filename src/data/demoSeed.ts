import type { StoryStatus } from '../types';
import type { MemorySeed } from './memoryStore';

/**
 * A small, deterministic dataset so the demo (credential-free) mode shows a
 * populated board on first load. Regenerated on each call to avoid shared
 * mutable state between store instances.
 */
export function demoSeed(): MemorySeed {
  const user = { id: 'demo-user', email: 'demo@mation.dev' };
  const now = '2026-06-01T09:00:00.000Z';

  return {
    user,
    profiles: [
      { id: 'demo-user', email: 'demo@mation.dev', full_name: 'Demo User', avatar_url: null },
      { id: 'ada', email: 'ada@mation.dev', full_name: 'Ada Lovelace', avatar_url: null },
      { id: 'linus', email: 'linus@mation.dev', full_name: 'Linus Ng', avatar_url: null },
    ],
    projects: [
      {
        id: 'proj-demo',
        name: 'Website Relaunch',
        slug: 'website-relaunch',
        description: 'Cross-functional squad shipping the new marketing site.',
        owner_id: 'demo-user',
        created_at: now,
      },
    ],
    sprints: [
      {
        id: 'sprint-1',
        project_id: 'proj-demo',
        name: 'Sprint 1 · Foundations',
        start_date: '2026-06-01',
        end_date: '2026-06-14',
        closed: false,
        created_at: now,
      },
    ],
    stories: [
      story('s1', 'Set up design system tokens', 'done', 3, 0, 'ada', 'sprint-1'),
      story('s2', 'Build responsive navigation', 'in_progress', 5, 0, 'linus', 'sprint-1'),
      story('s3', 'Homepage hero section', 'ready', 8, 0, 'ada', 'sprint-1'),
      story('s4', 'Contact form with validation', 'new', 3, 0, null, 'sprint-1'),
      story('s5', 'SEO metadata + sitemap', 'new', 2, 1, null, null),
      story('s6', 'Accessibility audit pass', 'ready_for_test', 5, 0, 'linus', 'sprint-1'),
    ],
    issues: [
      {
        id: 'i1',
        project_id: 'proj-demo',
        title: 'Nav overlaps logo on tablet widths',
        description: 'Reproduces between 768px and 900px.',
        type: 'bug',
        priority: 'high',
        status: 'open',
        assignee_id: 'linus',
        created_at: now,
      },
    ],
  };
}

function story(
  id: string,
  title: string,
  status: StoryStatus,
  points: number,
  position: number,
  assignee_id: string | null,
  sprint_id: string | null,
) {
  return {
    id,
    project_id: 'proj-demo',
    sprint_id,
    title,
    description: null,
    status,
    points,
    position,
    assignee_id,
    created_at: '2026-06-01T09:00:00.000Z',
  };
}
