import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../src/constants/notes.js';
import { useNotes } from '../src/composables/useNotes.js';

function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key) => (store.has(key) ? store.get(key) : null)),
    setItem: vi.fn((key, value) => {
      store.set(key, String(value));
    }),
    removeItem: vi.fn((key) => {
      store.delete(key);
    }),
    clear: vi.fn(() => {
      store.clear();
    }),
  };
}

describe('useNotes', () => {
  let mockStorage;

  beforeEach(() => {
    mockStorage = createMockStorage();
  });

  it('seeds initial demo notes on first launch and saves them to localStorage', () => {
    const { notes, counts } = useNotes({ storage: mockStorage });

    expect(notes.value).toHaveLength(3);
    expect(counts.value).toEqual({
      total: 3,
      active: 2,
      archived: 1,
      pinned: 1,
    });
    expect(mockStorage.setItem).toHaveBeenCalledWith(
      STORAGE_KEY,
      expect.any(String)
    );
  });

  it('loads existing notes from localStorage without overwriting with seed data', () => {
    const existing = [
      {
        id: 'custom-1',
        title: 'Saved note',
        content: 'Loaded from storage',
        category: 'personal',
        priority: 'medium',
        tags: [],
        pinned: false,
        archived: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ];
    mockStorage = createMockStorage({
      [STORAGE_KEY]: JSON.stringify(existing),
    });

    const { notes } = useNotes({ storage: mockStorage });
    expect(notes.value).toHaveLength(1);
    expect(notes.value[0].id).toBe('custom-1');
  });

  it('adds, updates, toggles archive/pin, and deletes notes while persisting changes', () => {
    mockStorage = createMockStorage({ [STORAGE_KEY]: '[]' });
    const { notes, addNote, updateNote, toggleArchive, togglePin, deleteNote } =
      useNotes({ storage: mockStorage });

    const created = addNote({
      title: '  New note  ',
      content: 'Body text',
      category: 'work',
      priority: 'high',
      tags: ['important'],
      pinned: false,
    });

    expect(created.ok).toBe(true);
    expect(notes.value).toHaveLength(1);
    const id = created.note.id;

    const updated = updateNote(id, {
      title: 'Updated title',
      content: 'Updated content',
      category: 'study',
      priority: 'low',
      tags: ['question'],
      pinned: true,
    });
    expect(updated.ok).toBe(true);
    expect(notes.value[0].title).toBe('Updated title');
    expect(notes.value[0].pinned).toBe(true);

    toggleArchive(id);
    expect(notes.value[0].archived).toBe(true);
    toggleArchive(id);
    expect(notes.value[0].archived).toBe(false);

    togglePin(id);
    expect(notes.value[0].pinned).toBe(false);

    const removed = deleteNote(id);
    expect(removed).toBe(true);
    expect(notes.value).toHaveLength(0);

    const savedPayload = JSON.parse(
      mockStorage.setItem.mock.calls.at(-1)[1]
    );
    expect(savedPayload).toEqual([]);
  });
});
