import { describe, expect, it } from 'vitest';
import { validateNote } from '../src/utils/validateNote.js';

describe('validateNote', () => {
  it('rejects an empty or whitespace-only title', () => {
    const result = validateNote({
      title: '   ',
      content: 'Valid note text',
      category: 'study',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.title).toBeTruthy();
  });

  it('rejects an empty or whitespace-only content', () => {
    const result = validateNote({
      title: 'Valid title',
      content: '   \n\t  ',
      category: 'work',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.content).toBeTruthy();
  });

  it('rejects a title longer than 120 characters after trimming', () => {
    const result = validateNote({
      title: 'a'.repeat(121),
      content: 'Some content',
      category: 'ideas',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.title).toContain('120');
  });

  it('trims surrounding whitespace on title and content when valid', () => {
    const result = validateNote({
      title: '   Meeting notes   ',
      content: '   Line one\nLine two   ',
      category: 'work',
      priority: 'high',
      tags: ['urgent', 'unknown-tag'],
      pinned: true,
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.sanitized).toEqual({
      title: 'Meeting notes',
      content: 'Line one\nLine two',
      category: 'work',
      priority: 'high',
      tags: ['urgent'],
      pinned: true,
    });
  });

  it('rejects content exceeding 2000 characters', () => {
    const result = validateNote({
      title: 'Long content check',
      content: 'x'.repeat(2001),
      category: 'personal',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.content).toContain('2000');
  });
});
