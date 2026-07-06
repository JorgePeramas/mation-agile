import { describe, it, expect } from 'vitest';
import { buildBoard, moveStory } from './board';
import type { UserStory } from '../types';

function story(partial: Partial<UserStory> & Pick<UserStory, 'id'>): UserStory {
  return {
    project_id: 'p1',
    sprint_id: null,
    title: partial.id,
    description: null,
    status: 'new',
    points: null,
    position: 0,
    assignee_id: null,
    created_at: '2026-01-01T00:00:00Z',
    ...partial,
  };
}

describe('buildBoard', () => {
  it('groups stories by status and sorts by position', () => {
    const board = buildBoard([
      story({ id: 'b', status: 'new', position: 1 }),
      story({ id: 'a', status: 'new', position: 0 }),
      story({ id: 'c', status: 'done', position: 0 }),
    ]);
    expect(board.new.map((s) => s.id)).toEqual(['a', 'b']);
    expect(board.done.map((s) => s.id)).toEqual(['c']);
    expect(board.in_progress).toEqual([]);
  });

  it('omits archived stories from the board', () => {
    const board = buildBoard([story({ id: 'x', status: 'archived' })]);
    expect(Object.values(board).flat()).toHaveLength(0);
  });
});

describe('moveStory', () => {
  it('moves a story to another column and reindexes both', () => {
    const board = buildBoard([
      story({ id: 'a', status: 'new', position: 0 }),
      story({ id: 'b', status: 'new', position: 1 }),
      story({ id: 'c', status: 'in_progress', position: 0 }),
    ]);
    const { board: next, changed } = moveStory(board, 'a', 'in_progress', 0);

    expect(next.new.map((s) => s.id)).toEqual(['b']);
    expect(next.in_progress.map((s) => s.id)).toEqual(['a', 'c']);
    expect(next.new[0].position).toBe(0);
    expect(next.in_progress.find((s) => s.id === 'a')!.status).toBe('in_progress');

    // b re-indexed from 1->0, a moved+restatused, c pushed from 0->1.
    expect(changed.map((s) => s.id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('reorders within the same column', () => {
    const board = buildBoard([
      story({ id: 'a', position: 0 }),
      story({ id: 'b', position: 1 }),
      story({ id: 'c', position: 2 }),
    ]);
    const { board: next, changed } = moveStory(board, 'c', 'new', 0);
    expect(next.new.map((s) => s.id)).toEqual(['c', 'a', 'b']);
    // every story's position shifted
    expect(changed.map((s) => s.id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('appends when index is out of range', () => {
    const board = buildBoard([
      story({ id: 'a', status: 'new', position: 0 }),
      story({ id: 'b', status: 'done', position: 0 }),
    ]);
    const { board: next } = moveStory(board, 'a', 'done', 99);
    expect(next.done.map((s) => s.id)).toEqual(['b', 'a']);
  });

  it('is a no-op for an unknown story id', () => {
    const board = buildBoard([story({ id: 'a' })]);
    const { board: next, changed } = moveStory(board, 'nope', 'done', 0);
    expect(changed).toHaveLength(0);
    expect(next).toBe(board);
  });

  it('reports no changes when moving to the same position', () => {
    const board = buildBoard([
      story({ id: 'a', position: 0 }),
      story({ id: 'b', position: 1 }),
    ]);
    const { changed } = moveStory(board, 'a', 'new', 0);
    expect(changed).toHaveLength(0);
  });
});
