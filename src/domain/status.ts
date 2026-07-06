import type { StoryStatus } from '../types';
import { BOARD_COLUMNS } from '../types';

/**
 * Allowed status transitions. Any board column can move to any other board
 * column (agile teams reprioritise freely), and anything can be archived.
 * `archived` stories can only return to `new`.
 */
const TRANSITIONS: Record<StoryStatus, StoryStatus[]> = {
  new: [...BOARD_COLUMNS.filter((s) => s !== 'new'), 'archived'],
  ready: [...BOARD_COLUMNS.filter((s) => s !== 'ready'), 'archived'],
  in_progress: [...BOARD_COLUMNS.filter((s) => s !== 'in_progress'), 'archived'],
  ready_for_test: [
    ...BOARD_COLUMNS.filter((s) => s !== 'ready_for_test'),
    'archived',
  ],
  done: [...BOARD_COLUMNS.filter((s) => s !== 'done'), 'archived'],
  archived: ['new'],
};

export function canTransition(from: StoryStatus, to: StoryStatus): boolean {
  if (from === to) return false;
  return TRANSITIONS[from].includes(to);
}

/** The status one column to the right on the board, or null if already last. */
export function nextStatus(status: StoryStatus): StoryStatus | null {
  const i = BOARD_COLUMNS.indexOf(status);
  if (i === -1 || i === BOARD_COLUMNS.length - 1) return null;
  return BOARD_COLUMNS[i + 1];
}

/** The status one column to the left on the board, or null if already first. */
export function previousStatus(status: StoryStatus): StoryStatus | null {
  const i = BOARD_COLUMNS.indexOf(status);
  if (i <= 0) return null;
  return BOARD_COLUMNS[i - 1];
}

export function isComplete(status: StoryStatus): boolean {
  return status === 'done';
}
