import { PRIORITY_MAP } from '../constants/notes.js';

/**
 * Filter and sort notes without mutating the source array.
 * Pinned notes always remain at the top regardless of sort mode.
 * @param {Array<object>} notes
 * @param {{ search?: string, category?: string, status?: string, sortBy?: string }} filters
 * @returns {Array<object>}
 */
export function filterAndSortNotes(notes, filters = {}) {
  if (!Array.isArray(notes)) {
    return [];
  }

  const search = typeof filters.search === 'string' ? filters.search.trim().toLowerCase() : '';
  const category = filters.category || 'all';
  const status = filters.status || 'all';
  const sortBy = filters.sortBy || 'newest';

  const filtered = notes.filter((note) => {
    if (category !== 'all' && note.category !== category) {
      return false;
    }

    if (status === 'active' && note.archived) {
      return false;
    }
    if (status === 'archived' && !note.archived) {
      return false;
    }
    if (status === 'pinned' && !note.pinned) {
      return false;
    }

    if (search) {
      const titleMatch = (note.title || '').toLowerCase().includes(search);
      const contentMatch = (note.content || '').toLowerCase().includes(search);
      if (!titleMatch && !contentMatch) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }

    if (sortBy === 'oldest') {
      return Date.parse(a.createdAt || 0) - Date.parse(b.createdAt || 0);
    }

    if (sortBy === 'priority') {
      const weightDiff =
        (PRIORITY_MAP[b.priority]?.weight ?? 0) - (PRIORITY_MAP[a.priority]?.weight ?? 0);
      if (weightDiff !== 0) {
        return weightDiff;
      }
      return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
    }

    if (sortBy === 'title') {
      const titleCompare = (a.title || '').localeCompare(b.title || '', 'ru', {
        sensitivity: 'base',
      });
      if (titleCompare !== 0) {
        return titleCompare;
      }
      return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
    }

    return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
  });
}
