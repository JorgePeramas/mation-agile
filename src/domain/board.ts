import type { StoryStatus, UserStory } from '../types';
import { BOARD_COLUMNS } from '../types';

/** A board is a map from each visible column status to an ordered list of stories. */
export type Board = Record<StoryStatus, UserStory[]>;

function emptyBoard(): Board {
  return BOARD_COLUMNS.reduce((acc, status) => {
    acc[status] = [];
    return acc;
  }, {} as Board);
}

/**
 * Group stories into board columns, sorted by their `position` field.
 * Stories whose status is not a visible board column (e.g. `archived`) are
 * omitted.
 */
export function buildBoard(stories: UserStory[]): Board {
  const board = emptyBoard();
  for (const story of stories) {
    const column = board[story.status];
    if (column) column.push(story);
  }
  for (const status of BOARD_COLUMNS) {
    board[status].sort((a, b) => a.position - b.position);
  }
  return board;
}

/** Reassign sequential positions (0,1,2,...) to a column's stories. */
function reindex(stories: UserStory[]): UserStory[] {
  return stories.map((s, i) => (s.position === i ? s : { ...s, position: i }));
}

export interface MoveResult {
  board: Board;
  /** Stories whose status or position changed and must be persisted. */
  changed: UserStory[];
}

/**
 * Move a story to `toStatus` at index `toIndex`, recomputing positions for the
 * affected column(s). Returns the new board plus the minimal set of stories
 * that changed so callers can persist just those.
 *
 * A negative or out-of-range `toIndex` appends to the end of the target column.
 */
export function moveStory(
  board: Board,
  storyId: string,
  toStatus: StoryStatus,
  toIndex: number,
): MoveResult {
  const fromStatus = (Object.keys(board) as StoryStatus[]).find((status) =>
    board[status].some((s) => s.id === storyId),
  );

  if (!fromStatus || !board[toStatus]) {
    return { board, changed: [] };
  }

  const moving = board[fromStatus].find((s) => s.id === storyId)!;

  // Remove from source column.
  const source = board[fromStatus].filter((s) => s.id !== storyId);

  // Build destination column (same array as source when moving within a column).
  const destBase = fromStatus === toStatus ? source : [...board[toStatus]];
  const updatedMoving =
    moving.status === toStatus ? moving : { ...moving, status: toStatus };

  const clampedIndex =
    toIndex < 0 || toIndex > destBase.length ? destBase.length : toIndex;
  destBase.splice(clampedIndex, 0, updatedMoving);

  const next: Board = { ...board };
  if (fromStatus === toStatus) {
    next[toStatus] = reindex(destBase);
  } else {
    next[fromStatus] = reindex(source);
    next[toStatus] = reindex(destBase);
  }

  // Diff against the original board to find changed stories.
  const before = new Map<string, UserStory>();
  for (const status of Object.keys(board) as StoryStatus[]) {
    for (const s of board[status]) before.set(s.id, s);
  }
  const changed: UserStory[] = [];
  for (const status of Object.keys(next) as StoryStatus[]) {
    for (const s of next[status]) {
      const prev = before.get(s.id);
      if (!prev || prev.position !== s.position || prev.status !== s.status) {
        changed.push(s);
      }
    }
  }

  return { board: next, changed };
}
