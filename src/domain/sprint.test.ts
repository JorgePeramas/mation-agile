import { describe, it, expect } from 'vitest';
import { isDateInSprint, sprintDurationDays, sprintStats } from './sprint';
import type { Sprint, UserStory } from '../types';

function story(points: number | null, status: UserStory['status']): UserStory {
  return {
    id: Math.random().toString(36),
    project_id: 'p1',
    sprint_id: 's1',
    title: 't',
    description: null,
    status,
    points,
    position: 0,
    assignee_id: null,
    created_at: '2026-01-01T00:00:00Z',
  };
}

function sprint(partial: Partial<Sprint>): Sprint {
  return {
    id: 's1',
    project_id: 'p1',
    name: 'Sprint 1',
    start_date: null,
    end_date: null,
    closed: false,
    created_at: '2026-01-01T00:00:00Z',
    ...partial,
  };
}

describe('sprintStats', () => {
  it('summarises points and story counts', () => {
    const stats = sprintStats([
      story(3, 'done'),
      story(5, 'in_progress'),
      story(2, 'done'),
    ]);
    expect(stats.totalPoints).toBe(10);
    expect(stats.completedPoints).toBe(5);
    expect(stats.remainingPoints).toBe(5);
    expect(stats.storyCount).toBe(3);
    expect(stats.completedStoryCount).toBe(2);
    expect(stats.completionRatio).toBeCloseTo(0.5);
  });

  it('handles an empty sprint', () => {
    const stats = sprintStats([]);
    expect(stats.totalPoints).toBe(0);
    expect(stats.completionRatio).toBe(0);
  });
});

describe('sprintDurationDays', () => {
  it('counts inclusive days', () => {
    expect(
      sprintDurationDays(sprint({ start_date: '2026-01-01', end_date: '2026-01-14' })),
    ).toBe(14);
  });

  it('returns null when dates are missing', () => {
    expect(sprintDurationDays(sprint({}))).toBeNull();
  });

  it('returns null when end precedes start', () => {
    expect(
      sprintDurationDays(sprint({ start_date: '2026-01-14', end_date: '2026-01-01' })),
    ).toBeNull();
  });
});

describe('isDateInSprint', () => {
  const s = sprint({ start_date: '2026-01-01', end_date: '2026-01-14' });

  it('includes boundary dates', () => {
    expect(isDateInSprint(s, '2026-01-01')).toBe(true);
    expect(isDateInSprint(s, '2026-01-14')).toBe(true);
  });

  it('excludes dates outside the window', () => {
    expect(isDateInSprint(s, '2025-12-31')).toBe(false);
    expect(isDateInSprint(s, '2026-01-15')).toBe(false);
  });

  it('is false for an undated sprint', () => {
    expect(isDateInSprint(sprint({}), '2026-01-05')).toBe(false);
  });
});
