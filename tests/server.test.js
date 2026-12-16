// @vitest-environment node
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.js';

describe('Notes REST API server', () => {
  let tempDir;
  let dbPath;
  let originalDbEnv;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'notes-app-server-'));
    dbPath = path.join(tempDir, 'nested', 'notes.json');
    originalDbEnv = process.env.NOTES_DB_PATH;
    process.env.NOTES_DB_PATH = dbPath;
  });

  afterEach(async () => {
    if (originalDbEnv === undefined) {
      delete process.env.NOTES_DB_PATH;
    } else {
      process.env.NOTES_DB_PATH = originalDbEnv;
    }
    await rm(tempDir, { recursive: true, force: true });
  });

  it('responds with status ok on GET /api/health', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns an empty array on first launch and auto-creates NOTES_DB_PATH file', async () => {
    const app = createApp();
    const res = await request(app).get('/api/notes');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);

    const fileContent = await readFile(dbPath, 'utf8');
    expect(JSON.parse(fileContent)).toEqual([]);
  });

  it('creates a note on POST /api/notes with server-generated metadata', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/notes')
      .send({
        title: '  Серверная заметка  ',
        content: '  Проверить сохранение в JSON  ',
        category: 'work',
        priority: 'high',
        tags: ['important', 'unknown-tag'],
        pinned: true,
      });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Серверная заметка',
      content: 'Проверить сохранение в JSON',
      category: 'work',
      priority: 'high',
      tags: ['important'],
      pinned: true,
      archived: false,
    });
    expect(typeof res.body.id).toBe('string');
    expect(res.body.id.length).toBeGreaterThan(0);
    expect(res.body.createdAt).toBeTruthy();
    expect(res.body.updatedAt).toBeTruthy();
  });

  it('returns 422 with validation errors when POST /api/notes has an empty title', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/notes')
      .send({
        title: '   ',
        content: 'Корректный текст',
        category: 'study',
      });

    expect(res.status).toBe(422);
    expect(res.body.errors).toBeDefined();
    expect(res.body.errors.title).toBeTruthy();
  });

  it('returns 400 on malformed JSON without crashing', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/notes')
      .set('Content-Type', 'application/json')
      .send('{"title": broken');

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('fetches a single note by id or returns 404 when missing', async () => {
    const app = createApp();
    const created = await request(app)
      .post('/api/notes')
      .send({
        title: 'Поиск по ID',
        content: 'Текст заметки',
        category: 'personal',
      });

    const found = await request(app).get(`/api/notes/${created.body.id}`);
    expect(found.status).toBe(200);
    expect(found.body.id).toBe(created.body.id);

    const missing = await request(app).get('/api/notes/non-existent-id');
    expect(missing.status).toBe(404);
  });

  it('updates an existing note on PUT /api/notes/:id and handles 404 and 422', async () => {
    const app = createApp();
    const created = await request(app)
      .post('/api/notes')
      .send({
        title: 'Исходный заголовок',
        content: 'Исходный текст',
        category: 'ideas',
      });

    const updated = await request(app)
      .put(`/api/notes/${created.body.id}`)
      .send({
        title: 'Обновлённый заголовок',
        content: 'Обновлённый текст',
        category: 'work',
        priority: 'high',
        tags: ['urgent'],
        pinned: true,
        archived: true,
      });

    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: created.body.id,
      title: 'Обновлённый заголовок',
      content: 'Обновлённый текст',
      category: 'work',
      priority: 'high',
      tags: ['urgent'],
      pinned: true,
      archived: true,
    });

    const invalidUpdate = await request(app)
      .put(`/api/notes/${created.body.id}`)
      .send({
        title: '',
        content: 'Текст',
        category: 'work',
      });
    expect(invalidUpdate.status).toBe(422);

    const notFoundUpdate = await request(app)
      .put('/api/notes/missing-id')
      .send({
        title: 'Корректный',
        content: 'Корректный текст',
        category: 'work',
      });
    expect(notFoundUpdate.status).toBe(404);
  });

  it('deletes a note on DELETE /api/notes/:id and returns 404 when absent', async () => {
    const app = createApp();
    const created = await request(app)
      .post('/api/notes')
      .send({
        title: 'Удаляемая заметка',
        content: 'Будет удалена',
        category: 'personal',
      });

    const deleted = await request(app).delete(`/api/notes/${created.body.id}`);
    expect(deleted.status).toBe(204);

    const afterDelete = await request(app).get(`/api/notes/${created.body.id}`);
    expect(afterDelete.status).toBe(404);

    const secondDelete = await request(app).delete(`/api/notes/${created.body.id}`);
    expect(secondDelete.status).toBe(404);
  });

  it('persists notes on disk across separate app instances', async () => {
    const firstApp = createApp();
    const created = await request(firstApp)
      .post('/api/notes')
      .send({
        title: 'Персистентная заметка',
        content: 'Должна сохраниться между запусками',
        category: 'study',
      });
    expect(created.status).toBe(201);

    const secondApp = createApp();
    const listRes = await request(secondApp).get('/api/notes');
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].id).toBe(created.body.id);
    expect(listRes.body[0].title).toBe('Персистентная заметка');
  });
});
