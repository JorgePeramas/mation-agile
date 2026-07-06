import type { StoryStatus, UserStory } from '../types';

/** Sum of story points, treating unestimated (null) stories as 0. */
export function totalPoints(stories: UserStory[]): number {
  return stories.reduce((sum, s) => sum + (s.points ?? 0), 0);
}

/** Sum of points for stories currently in the `done` column. */
export function completedPoints(stories: UserStory[]): number {
  return totalPoints(stories.filter((s) => s.status === 'done'));
}

/**
 * Completion ratio in the range [0, 1] based on story points. Sprints with no
 * estimated points report 0 to avoid dividing by zero.
 */
export function completionRatio(stories: UserStory[]): number {
  const total = totalPoints(stories);
  if (total === 0) return 0;
  return completedPoints(stories) / total;
}

/** Points grouped by status, useful for sprint/column summaries. */
export function pointsByStatus(stories: UserStory[]): Record<StoryStatus, number> {
  const acc = {} as Record<StoryStatus, number>;
  for (const s of stories) {
    acc[s.status] = (acc[s.status] ?? 0) + (s.points ?? 0);
  }
  return acc;
}
