import { STORAGE_KEY } from '../constants/notes.js';
import { createSeedNotes } from '../data/seed.js';

function resolveBrowserStorage(customStorage) {
  if (customStorage) {
    return customStorage;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return globalThis.localStorage ?? null;
}

/**
 * Resolve configured API base URL from explicit option or Vite environment.
 * Returns null when remote mode is disabled.
 * @param {string} [overrideUrl]
 * @returns {string | null}
 */
export function resolveApiBaseUrl(overrideUrl) {
  const raw =
    overrideUrl !== undefined
      ? overrideUrl
      : import.meta.env?.VITE_API_URL;
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim().replace(/\/+$/, '');
  return trimmed || null;
}

/**
 * Determine storage mode ('remote' or 'local') based on configuration.
 * @param {string} [overrideUrl]
 * @returns {'local' | 'remote'}
 */
export function resolveStorageMode(overrideUrl) {
  return resolveApiBaseUrl(overrideUrl) ? 'remote' : 'local';
}

/**
 * Build endpoint URL for notes API supporting both proxy paths (/api) and full base URLs.
 * @param {string} baseUrl
 * @param {string} [noteId]
 * @returns {string}
 */
export function buildNotesEndpoint(baseUrl, noteId = '') {
  const normalized = baseUrl.trim().replace(/\/+$/, '');
  const prefix = normalized.endsWith('/api') ? normalized : `${normalized}/api`;
  if (!noteId) {
    return `${prefix}/notes`;
  }
  return `${prefix}/notes/${encodeURIComponent(noteId)}`;
}

/**
 * Synchronous localStorage persistence adapter.
 * @param {Storage} [customStorage]
 */
export function createLocalNotesStorage(customStorage) {
  const storage = resolveBrowserStorage(customStorage);

  function loadNotes() {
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

  function saveNotes(notes) {
    if (!storage) {
      return;
    }
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage write errors (e.g. quota exceeded).
    }
  }

  return {
    mode: 'local',
    loadNotes,
    saveNotes,
  };
}

/**
 * Asynchronous HTTP persistence adapter backed by the Express REST API.
 * @param {string} apiUrl
 * @param {typeof fetch} [fetchImpl]
 */
export function createRemoteNotesStorage(apiUrl, fetchImpl) {
  const baseUrl = resolveApiBaseUrl(apiUrl);
  if (!baseUrl) {
    throw new Error('API URL is required for remote storage');
  }

  const fetchFn = fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    throw new Error('Fetch API is unavailable');
  }

  async function request(url, init = {}) {
    let response;
    try {
      response = await fetchFn(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(init.headers || {}),
        },
      });
    } catch (networkError) {
      const err = new Error(
        networkError?.message
          ? `Ошибка сети: ${networkError.message}`
          : 'Не удалось подключиться к серверу'
      );
      err.cause = networkError;
      throw err;
    }

    if (!response.ok) {
      let errorBody = null;
      try {
        errorBody = await response.json();
      } catch {
        errorBody = null;
      }

      let message = `Ошибка сервера (${response.status})`;
      if (errorBody && typeof errorBody === 'object') {
        if (errorBody.errors && typeof errorBody.errors === 'object') {
          const messages = Object.values(errorBody.errors).filter(Boolean);
          if (messages.length > 0) {
            message = messages.join('; ');
          }
        } else if (typeof errorBody.error === 'string' && errorBody.error) {
          message = errorBody.error;
        } else if (typeof errorBody.message === 'string' && errorBody.message) {
          message = errorBody.message;
        }
      }

      const err = new Error(message);
      err.status = response.status;
      if (errorBody?.errors && typeof errorBody.errors === 'object') {
        err.validationErrors = errorBody.errors;
      }
      throw err;
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  return {
    mode: 'remote',
    baseUrl,
    async getAll() {
      const data = await request(buildNotesEndpoint(baseUrl), { method: 'GET' });
      if (!Array.isArray(data)) {
        throw new Error('Сервер вернул некорректный список заметок');
      }
      return data;
    },
    async create(payload) {
      return request(buildNotesEndpoint(baseUrl), {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    async update(id, payload) {
      return request(buildNotesEndpoint(baseUrl, id), {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },
    async remove(id) {
      await request(buildNotesEndpoint(baseUrl, id), { method: 'DELETE' });
      return true;
    },
  };
}

/**
 * Create a local or remote notes storage adapter based on options or environment.
 * @param {{ storage?: Storage, apiUrl?: string, fetch?: typeof fetch }} [options]
 */
export function createNotesStorage(options = {}) {
  if (options.storage) {
    return createLocalNotesStorage(options.storage);
  }

  const baseUrl = resolveApiBaseUrl(options.apiUrl);
  if (baseUrl) {
    return createRemoteNotesStorage(baseUrl, options.fetch);
  }

  return createLocalNotesStorage();
}
