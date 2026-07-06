import type { Sprint, UserStory } from '../types';
import { completedPoints, totalPoints } from './points';

export interface SprintStats {
  totalPoints: number;
  completedPoints: number;
  remainingPoints: number;
  storyCount: number;
  completedStoryCount: number;
  completionRatio: number;
}

export function sprintStats(stories: UserStory[]): SprintStats {
  const total = totalPoints(stories);
  const done = completedPoints(stories);
  return {
    totalPoints: total,
    completedPoints: done,
    remainingPoints: total - done,
    storyCount: stories.length,
    completedStoryCount: stories.filter((s) => s.status === 'done').length,
    completionRatio: total === 0 ? 0 : done / total,
  };
}

/** Whole days between start and end (inclusive of the start day). */
export function sprintDurationDays(sprint: Sprint): number | null {
  if (!sprint.start_date || !sprint.end_date) return null;
  const start = Date.parse(sprint.start_date);
  const end = Date.parse(sprint.end_date);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return Math.round((end - start) / 86_400_000) + 1;
}

/**
 * Whether a date falls within the sprint window (inclusive). Dates are compared
 * at day granularity in UTC.
 */
export function isDateInSprint(sprint: Sprint, isoDate: string): boolean {
  if (!sprint.start_date || !sprint.end_date) return false;
  const day = Date.parse(isoDate.slice(0, 10));
  const start = Date.parse(sprint.start_date.slice(0, 10));
  const end = Date.parse(sprint.end_date.slice(0, 10));
  if (Number.isNaN(day) || Number.isNaN(start) || Number.isNaN(end)) return false;
  return day >= start && day <= end;
}
