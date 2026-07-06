import { describe, it, expect } from 'vitest';
import { canTransition, isComplete, nextStatus, previousStatus } from './status';

describe('canTransition', () => {
  it('allows moving between board columns', () => {
    expect(canTransition('new', 'in_progress')).toBe(true);
    expect(canTransition('done', 'in_progress')).toBe(true);
  });

  it('allows archiving from any column', () => {
    expect(canTransition('new', 'archived')).toBe(true);
    expect(canTransition('done', 'archived')).toBe(true);
  });

  it('only lets archived stories return to new', () => {
    expect(canTransition('archived', 'new')).toBe(true);
    expect(canTransition('archived', 'done')).toBe(false);
  });

  it('rejects a no-op transition to the same status', () => {
    expect(canTransition('new', 'new')).toBe(false);
  });
});

describe('nextStatus / previousStatus', () => {
  it('walks the board columns forward', () => {
    expect(nextStatus('new')).toBe('ready');
    expect(nextStatus('done')).toBeNull();
  });

  it('walks the board columns backward', () => {
    expect(previousStatus('ready')).toBe('new');
    expect(previousStatus('new')).toBeNull();
  });

  it('returns null for non-board statuses', () => {
    expect(nextStatus('archived')).toBeNull();
    expect(previousStatus('archived')).toBeNull();
  });
});

describe('isComplete', () => {
  it('is true only for done', () => {
    expect(isComplete('done')).toBe(true);
    expect(isComplete('ready_for_test')).toBe(false);
  });
});
