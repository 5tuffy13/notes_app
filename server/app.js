import cors from 'cors';
import express from 'express';
import { generateId } from '../src/utils/generateId.js';
import { validateNote } from '../src/utils/validateNote.js';
import { createNotesStore } from './store.js';

/**
 * Create an Express application configured with notes REST API routes.
 * @param {{ dbPath?: string, store?: ReturnType<typeof createNotesStore> }} [options]
 */
export function createApp(options = {}) {
  const app = express();
  const store = options.store ?? createNotesStore({ dbPath: options.dbPath });
  app.locals.store = store;

  app.use(cors());
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
    }
    return next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/notes', async (_req, res, next) => {
    try {
      const notes = await store.getAll();
      res.json(notes);
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/notes/:id', async (req, res, next) => {
    try {
      const note = await store.getById(req.params.id);
      if (!note) {
        return res.status(404).json({ error: 'Заметка не найдена' });
      }
      return res.json(note);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/notes', async (req, res, next) => {
    try {
      const validation = validateNote(req.body);
      if (!validation.valid) {
        return res.status(422).json({ errors: validation.errors });
      }

      const now = new Date().toISOString();
      const newNote = {
        id: generateId(),
        ...validation.sanitized,
        archived: Boolean(req.body?.archived),
        createdAt: now,
        updatedAt: now,
      };

      await store.create(newNote);
      return res.status(201).json(newNote);
    } catch (error) {
      return next(error);
    }
  });

  app.put('/api/notes/:id', async (req, res, next) => {
    try {
      const existing = await store.getById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Заметка не найдена' });
      }

      const validation = validateNote(req.body);
      if (!validation.valid) {
        return res.status(422).json({ errors: validation.errors });
      }

      const updated = await store.update(req.params.id, (current) => ({
        ...current,
        ...validation.sanitized,
        archived:
          req.body && typeof req.body.archived === 'boolean'
            ? req.body.archived
            : current.archived,
        updatedAt: new Date().toISOString(),
      }));

      return res.json(updated);
    } catch (error) {
      return next(error);
    }
  });

  app.delete('/api/notes/:id', async (req, res, next) => {
    try {
      const deleted = await store.remove(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Заметка не найдена' });
      }
      return res.status(204).send();
    } catch (error) {
      return next(error);
    }
  });

  app.use((_err, _req, res, _next) => {
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  });

  return app;
}
