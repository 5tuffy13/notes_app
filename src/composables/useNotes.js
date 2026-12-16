import { computed, ref } from 'vue';
import { createNotesStorage } from '../services/notesStorage.js';
import { generateId } from '../utils/generateId.js';
import { validateNote } from '../utils/validateNote.js';

/**
 * Manage notes state with synchronous localStorage or asynchronous REST API persistence.
 * @param {{
 *   storage?: Storage,
 *   apiUrl?: string,
 *   fetch?: typeof fetch,
 *   notesStorage?: ReturnType<typeof createNotesStorage>,
 *   autoLoad?: boolean,
 * }} [options]
 */
export function useNotes(options = {}) {
  const storageAdapter =
    options.notesStorage ??
    createNotesStorage({
      storage: options.storage,
      apiUrl: options.apiUrl,
      fetch: options.fetch,
    });

  const storageMode = storageAdapter.mode;
  const isRemote = storageMode === 'remote';

  const notes = ref(isRemote ? [] : storageAdapter.loadNotes());
  const loading = ref(false);
  const error = ref(null);
  let activeRequests = 0;

  function beginRequest() {
    activeRequests += 1;
    loading.value = true;
  }

  function endRequest() {
    activeRequests = Math.max(0, activeRequests - 1);
    loading.value = activeRequests > 0;
  }

  function clearError() {
    error.value = null;
  }

  function persistLocal() {
    if (!isRemote) {
      storageAdapter.saveNotes(notes.value);
    }
  }

  function replaceNoteInList(updatedNote) {
    const index = notes.value.findIndex((item) => item.id === updatedNote.id);
    if (index === -1) {
      notes.value = [updatedNote, ...notes.value];
      return;
    }
    const nextNotes = [...notes.value];
    nextNotes[index] = updatedNote;
    notes.value = nextNotes;
  }

  async function loadNotes() {
    if (!isRemote) {
      notes.value = storageAdapter.loadNotes();
      return notes.value;
    }

    clearError();
    beginRequest();
    try {
      const loaded = await storageAdapter.getAll();
      notes.value = loaded;
      return loaded;
    } catch (err) {
      error.value = err?.message || 'Не удалось загрузить заметки с сервера';
      return [];
    } finally {
      endRequest();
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

    if (!isRemote) {
      const now = new Date().toISOString();
      const newNote = {
        id: generateId(),
        ...validation.sanitized,
        archived: Boolean(payload?.archived),
        createdAt: now,
        updatedAt: now,
      };

      notes.value = [newNote, ...notes.value];
      persistLocal();
      return { ok: true, note: newNote };
    }

    return (async () => {
      clearError();
      beginRequest();
      try {
        const created = await storageAdapter.create({
          ...validation.sanitized,
          archived: Boolean(payload?.archived),
        });
        notes.value = [created, ...notes.value];
        return { ok: true, note: created };
      } catch (err) {
        error.value = err?.message || 'Не удалось создать заметку на сервере';
        return {
          ok: false,
          errors: err?.validationErrors || { form: error.value },
          serverError: error.value,
        };
      } finally {
        endRequest();
      }
    })();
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

    if (!isRemote) {
      const updatedNote = {
        ...existing,
        ...validation.sanitized,
        archived:
          typeof payload?.archived === 'boolean'
            ? payload.archived
            : existing.archived,
        updatedAt: new Date().toISOString(),
      };

      replaceNoteInList(updatedNote);
      persistLocal();
      return { ok: true, note: updatedNote };
    }

    return (async () => {
      clearError();
      beginRequest();
      try {
        const updated = await storageAdapter.update(id, {
          ...validation.sanitized,
          archived:
            typeof payload?.archived === 'boolean'
              ? payload.archived
              : existing.archived,
        });
        replaceNoteInList(updated);
        return { ok: true, note: updated };
      } catch (err) {
        error.value = err?.message || 'Не удалось обновить заметку на сервере';
        return {
          ok: false,
          errors: err?.validationErrors || { form: error.value },
          serverError: error.value,
        };
      } finally {
        endRequest();
      }
    })();
  }

  function deleteNote(id) {
    if (!isRemote) {
      const nextNotes = notes.value.filter((item) => item.id !== id);
      if (nextNotes.length === notes.value.length) {
        return false;
      }
      notes.value = nextNotes;
      persistLocal();
      return true;
    }

    return (async () => {
      clearError();
      beginRequest();
      try {
        await storageAdapter.remove(id);
        notes.value = notes.value.filter((item) => item.id !== id);
        return true;
      } catch (err) {
        error.value = err?.message || 'Не удалось удалить заметку на сервере';
        return false;
      } finally {
        endRequest();
      }
    })();
  }

  function toggleNoteFlag(id, field) {
    const existing = notes.value.find((item) => item.id === id);
    if (!existing) {
      return null;
    }

    const nextValue = !existing[field];

    if (!isRemote) {
      const updatedNote = {
        ...existing,
        [field]: nextValue,
        updatedAt: new Date().toISOString(),
      };
      replaceNoteInList(updatedNote);
      persistLocal();
      return updatedNote;
    }

    return (async () => {
      clearError();
      beginRequest();
      try {
        const updated = await storageAdapter.update(id, {
          title: existing.title,
          content: existing.content,
          category: existing.category,
          priority: existing.priority,
          tags: existing.tags,
          pinned: field === 'pinned' ? nextValue : existing.pinned,
          archived: field === 'archived' ? nextValue : existing.archived,
        });
        replaceNoteInList(updated);
        return updated;
      } catch (err) {
        error.value = err?.message || 'Не удалось обновить заметку на сервере';
        return null;
      } finally {
        endRequest();
      }
    })();
  }

  function toggleArchive(id) {
    return toggleNoteFlag(id, 'archived');
  }

  function togglePin(id) {
    return toggleNoteFlag(id, 'pinned');
  }

  if (isRemote && options.autoLoad !== false) {
    loadNotes();
  }

  return {
    notes,
    counts,
    loading,
    error,
    storageMode,
    clearError,
    loadNotes,
    addNote,
    updateNote,
    deleteNote,
    toggleArchive,
    togglePin,
  };
}
