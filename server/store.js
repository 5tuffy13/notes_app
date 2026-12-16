import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DB_PATH = path.resolve(__dirname, 'data/notes.json');

/**
 * Resolve the JSON storage file path from an explicit override or environment variable.
 * @param {string} [overridePath]
 * @returns {string}
 */
export function resolveDbPath(overridePath) {
  if (overridePath) {
    return path.resolve(overridePath);
  }
  if (process.env.NOTES_DB_PATH) {
    return path.resolve(process.env.NOTES_DB_PATH);
  }
  return DEFAULT_DB_PATH;
}

/**
 * Create a JSON-file-backed notes store with serialized async writes.
 * @param {{ dbPath?: string }} [options]
 */
export function createNotesStore(options = {}) {
  const filePath = resolveDbPath(options.dbPath);
  let queue = Promise.resolve();

  async function ensureFile() {
    await mkdir(path.dirname(filePath), { recursive: true });
    try {
      const content = await readFile(filePath, 'utf8');
      if (!content.trim()) {
        await writeFile(filePath, '[]\n', 'utf8');
        return [];
      }
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code === 'ENOENT') {
        await writeFile(filePath, '[]\n', 'utf8');
        return [];
      }
      throw error;
    }
  }

  function runSerialized(task) {
    const next = queue.then(task, task);
    queue = next.catch(() => {});
    return next;
  }

  async function init() {
    return runSerialized(() => ensureFile());
  }

  async function getAll() {
    return runSerialized(() => ensureFile());
  }

  async function getById(id) {
    const notes = await getAll();
    return notes.find((note) => note.id === id) ?? null;
  }

  async function saveAll(notes) {
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, `${JSON.stringify(notes, null, 2)}\n`, 'utf8');
  }

  async function create(note) {
    return runSerialized(async () => {
      const notes = await ensureFile();
      const nextNotes = [note, ...notes];
      await saveAll(nextNotes);
      return note;
    });
  }

  async function update(id, updater) {
    return runSerialized(async () => {
      const notes = await ensureFile();
      const index = notes.findIndex((item) => item.id === id);
      if (index === -1) {
        return null;
      }

      const updated = updater(notes[index]);
      const nextNotes = [...notes];
      nextNotes[index] = updated;
      await saveAll(nextNotes);
      return updated;
    });
  }

  async function remove(id) {
    return runSerialized(async () => {
      const notes = await ensureFile();
      const nextNotes = notes.filter((item) => item.id !== id);
      if (nextNotes.length === notes.length) {
        return false;
      }
      await saveAll(nextNotes);
      return true;
    });
  }

  return {
    filePath,
    init,
    getAll,
    getById,
    create,
    update,
    remove,
  };
}
