import { describe, it, expect } from 'vitest';
import {
  completedPoints,
  completionRatio,
  pointsByStatus,
  totalPoints,
} from './points';
import type { UserStory } from '../types';

function story(points: number | null, status: UserStory['status'] = 'new'): UserStory {
  return {
    id: Math.random().toString(36),
    project_id: 'p1',
    sprint_id: null,
    title: 't',
    description: null,
    status,
    points,
    position: 0,
    assignee_id: null,
    created_at: '2026-01-01T00:00:00Z',
  };
}

describe('points aggregation', () => {
  it('sums points, treating null as zero', () => {
    expect(totalPoints([story(3), story(null), story(5)])).toBe(8);
  });

  it('counts only done stories as completed', () => {
    const stories = [story(3, 'done'), story(5, 'in_progress'), story(2, 'done')];
    expect(completedPoints(stories)).toBe(5);
  });

  it('computes completion ratio', () => {
    const stories = [story(4, 'done'), story(4, 'new'), story(2, 'in_progress')];
    expect(completionRatio(stories)).toBeCloseTo(0.4);
  });

  it('returns 0 ratio when there are no points', () => {
    expect(completionRatio([story(null), story(0)])).toBe(0);
    expect(completionRatio([])).toBe(0);
  });

  it('groups points by status', () => {
    const grouped = pointsByStatus([
      story(3, 'new'),
      story(2, 'new'),
      story(5, 'done'),
    ]);
    expect(grouped.new).toBe(5);
    expect(grouped.done).toBe(5);
  });
});
