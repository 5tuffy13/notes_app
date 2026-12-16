/**
 * Generate a unique identifier using crypto.randomUUID with a safe fallback.
 * @returns {string}
 */
export function generateId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  const randomPart = Math.random().toString(36).slice(2, 10);
  return `note-${Date.now().toString(36)}-${randomPart}`;
}
