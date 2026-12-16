import { computed, ref } from 'vue';
import { STORAGE_KEY } from '../constants/notes.js';
import { createSeedNotes } from '../data/seed.js';
import { generateId } from '../utils/generateId.js';
import { validateNote } from '../utils/validateNote.js';

function resolveStorage(customStorage) {
  if (customStorage) {
    return customStorage;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return globalThis.localStorage ?? null;
}

function loadInitialNotes(storage) {
  if (!storage) {
    return createSeedNotes();
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seeded = createSeedNotes();
      storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fall back to seed data when stored payload is unreadable or malformed.
  }

  const seeded = createSeedNotes();
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // Ignore storage write failures in restricted environments.
  }
  return seeded;
}

/**
 * Manage notes state with synchronous localStorage persistence.
 * @param {{ storage?: Storage }} [options]
 */
export function useNotes(options = {}) {
  const storage = resolveStorage(options.storage);
  const notes = ref(loadInitialNotes(storage));

  function persist() {
    if (!storage) {
      return;
    }
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(notes.value));
    } catch {
      // Ignore storage write errors (e.g. quota exceeded).
    }
  }

  const counts = computed(() => {
    const list = notes.value;
    let active = 0;
    let archived = 0;
    let pinned = 0;

    for (const note of list) {
      if (note.archived) {
        archived += 1;
      } else {
        active += 1;
      }
      if (note.pinned) {
        pinned += 1;
      }
    }

    return {
      total: list.length,
      active,
      archived,
      pinned,
    };
  });

  function addNote(payload) {
    const validation = validateNote(payload);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }

    const now = new Date().toISOString();
    const newNote = {
      id: generateId(),
      ...validation.sanitized,
      archived: Boolean(payload?.archived),
      createdAt: now,
      updatedAt: now,
    };

    notes.value = [newNote, ...notes.value];
    persist();
    return { ok: true, note: newNote };
  }

  function updateNote(id, payload) {
    const index = notes.value.findIndex((item) => item.id === id);
    if (index === -1) {
      return { ok: false, errors: { form: 'Заметка не найдена' } };
    }

    const validation = validateNote(payload);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors };
    }

    const existing = notes.value[index];
    const updatedNote = {
      ...existing,
      ...validation.sanitized,
      updatedAt: new Date().toISOString(),
    };

    const nextNotes = [...notes.value];
    nextNotes[index] = updatedNote;
    notes.value = nextNotes;
    persist();
    return { ok: true, note: updatedNote };
  }

  function deleteNote(id) {
    const nextNotes = notes.value.filter((item) => item.id !== id);
    if (nextNotes.length === notes.value.length) {
      return false;
    }
    notes.value = nextNotes;
    persist();
    return true;
  }

  function toggleArchive(id) {
    const index = notes.value.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    const updatedNote = {
      ...notes.value[index],
      archived: !notes.value[index].archived,
      updatedAt: new Date().toISOString(),
    };
    const nextNotes = [...notes.value];
    nextNotes[index] = updatedNote;
    notes.value = nextNotes;
    persist();
    return updatedNote;
  }

  function togglePin(id) {
    const index = notes.value.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    const updatedNote = {
      ...notes.value[index],
      pinned: !notes.value[index].pinned,
      updatedAt: new Date().toISOString(),
    };
    const nextNotes = [...notes.value];
    nextNotes[index] = updatedNote;
    notes.value = nextNotes;
    persist();
    return updatedNote;
  }

  return {
    notes,
    counts,
    addNote,
    updateNote,
    deleteNote,
    toggleArchive,
    togglePin,
  };
}
