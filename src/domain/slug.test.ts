import { describe, it, expect } from 'vitest';
import { slugify, uniqueSlug } from './slug';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('My New Project')).toBe('my-new-project');
  });

  it('strips diacritics', () => {
    expect(slugify('Café Résumé')).toBe('cafe-resume');
  });

  it('collapses runs of non-alphanumerics', () => {
    expect(slugify('a  --  b__c')).toBe('a-b-c');
  });

  it('trims leading and trailing separators', () => {
    expect(slugify('  !!Hello!!  ')).toBe('hello');
  });

  it('returns empty string for input with no usable characters', () => {
    expect(slugify('!!!')).toBe('');
  });

  it('truncates to 60 characters without a trailing hyphen', () => {
    const result = slugify('word '.repeat(40));
    expect(result.length).toBeLessThanOrEqual(60);
    expect(result.endsWith('-')).toBe(false);
  });
});

describe('uniqueSlug', () => {
  it('returns the base slug when unused', () => {
    expect(uniqueSlug('My Project', [])).toBe('my-project');
  });

  it('appends -2 on first collision', () => {
    expect(uniqueSlug('My Project', ['my-project'])).toBe('my-project-2');
  });

  it('skips already-taken numeric suffixes', () => {
    expect(
      uniqueSlug('My Project', ['my-project', 'my-project-2', 'my-project-3']),
    ).toBe('my-project-4');
  });

  it('falls back to "project" for empty slugs', () => {
    expect(uniqueSlug('!!!', [])).toBe('project');
    expect(uniqueSlug('!!!', ['project'])).toBe('project-2');
  });
});
