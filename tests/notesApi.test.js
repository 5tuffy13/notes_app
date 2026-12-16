import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.vue';
import { useNotes } from '../src/composables/useNotes.js';
import {
  buildNotesEndpoint,
  createRemoteNotesStorage,
  resolveStorageMode,
} from '../src/services/notesStorage.js';

function createJsonResponse(data, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Remote notes storage & API client', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.unstubAllEnvs();
  });

  it('resolves storage mode and endpoint URLs for proxy and full URLs', () => {
    expect(resolveStorageMode('')).toBe('local');
    expect(resolveStorageMode('   ')).toBe('local');
    expect(resolveStorageMode('/api')).toBe('remote');
    expect(resolveStorageMode('http://localhost:3000')).toBe('remote');

    expect(buildNotesEndpoint('/api')).toBe('/api/notes');
    expect(buildNotesEndpoint('/api/', 'abc-1')).toBe('/api/notes/abc-1');
    expect(buildNotesEndpoint('http://localhost:3000')).toBe(
      'http://localhost:3000/api/notes'
    );
    expect(buildNotesEndpoint('http://localhost:3000/', 'abc-1')).toBe(
      'http://localhost:3000/api/notes/abc-1'
    );
  });

  it('loads notes list from remote API via global.fetch', async () => {
    const sample = [
      {
        id: 'srv-1',
        title: 'Заметка с сервера',
        content: 'Контент',
        category: 'work',
        priority: 'medium',
        tags: [],
        pinned: false,
        archived: false,
        createdAt: '2026-12-16T10:00:00.000Z',
        updatedAt: '2026-12-16T10:00:00.000Z',
      },
    ];
    globalThis.fetch = vi.fn().mockResolvedValueOnce(createJsonResponse(sample, 200));

    const remote = createRemoteNotesStorage('http://localhost:3000');
    const result = await remote.getAll();

    expect(result).toEqual(sample);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/notes',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('creates, updates, and deletes notes via remote API', async () => {
    const createdNote = {
      id: 'srv-2',
      title: 'Новая',
      content: 'Текст',
      category: 'study',
      priority: 'high',
      tags: ['urgent'],
      pinned: false,
      archived: false,
      createdAt: '2026-12-16T10:05:00.000Z',
      updatedAt: '2026-12-16T10:05:00.000Z',
    };
    const updatedNote = {
      ...createdNote,
      title: 'Обновлена',
      pinned: true,
    };

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(createJsonResponse(createdNote, 201))
      .mockResolvedValueOnce(createJsonResponse(updatedNote, 200))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const remote = createRemoteNotesStorage('/api');

    const created = await remote.create({
      title: 'Новая',
      content: 'Текст',
      category: 'study',
      priority: 'high',
      tags: ['urgent'],
      pinned: false,
    });
    expect(created).toEqual(createdNote);
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      1,
      '/api/notes',
      expect.objectContaining({ method: 'POST' })
    );

    const updated = await remote.update('srv-2', {
      title: 'Обновлена',
      content: 'Текст',
      category: 'study',
      priority: 'high',
      tags: ['urgent'],
      pinned: true,
    });
    expect(updated).toEqual(updatedNote);
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      2,
      '/api/notes/srv-2',
      expect.objectContaining({ method: 'PUT' })
    );

    const removed = await remote.remove('srv-2');
    expect(removed).toBe(true);
    expect(globalThis.fetch).toHaveBeenNthCalledWith(
      3,
      '/api/notes/srv-2',
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('parses HTTP errors including 422 validation errors and 500 server errors', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse({ errors: { title: 'Введите заголовок заметки' } }, 422)
      )
      .mockResolvedValueOnce(
        createJsonResponse({ error: 'База данных недоступна' }, 500)
      );

    const remote = createRemoteNotesStorage('/api');

    await expect(remote.create({ title: '' })).rejects.toMatchObject({
      status: 422,
      message: 'Введите заголовок заметки',
      validationErrors: { title: 'Введите заголовок заметки' },
    });

    await expect(remote.getAll()).rejects.toMatchObject({
      status: 500,
      message: 'База данных недоступна',
    });
  });

  it('drives async CRUD operations and error state in useNotes remote mode', async () => {
    const initialList = [
      {
        id: 'n-1',
        title: 'Стартовая',
        content: 'С сервера',
        category: 'work',
        priority: 'medium',
        tags: [],
        pinned: false,
        archived: false,
        createdAt: '2026-12-16T09:00:00.000Z',
        updatedAt: '2026-12-16T09:00:00.000Z',
      },
    ];
    const createdNote = {
      id: 'n-2',
      title: 'Добавленная',
      content: 'Новый текст',
      category: 'ideas',
      priority: 'low',
      tags: ['idea'],
      pinned: false,
      archived: false,
      createdAt: '2026-12-16T10:00:00.000Z',
      updatedAt: '2026-12-16T10:00:00.000Z',
    };
    const pinnedNote = { ...createdNote, pinned: true };

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(createJsonResponse(initialList, 200))
      .mockResolvedValueOnce(createJsonResponse(createdNote, 201))
      .mockResolvedValueOnce(createJsonResponse(pinnedNote, 200))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const state = useNotes({ apiUrl: '/api' });
    expect(state.storageMode).toBe('remote');
    expect(state.loading.value).toBe(true);

    await flushPromises();
    expect(state.loading.value).toBe(false);
    expect(state.notes.value).toEqual(initialList);

    const addRes = await state.addNote({
      title: 'Добавленная',
      content: 'Новый текст',
      category: 'ideas',
      priority: 'low',
      tags: ['idea'],
      pinned: false,
    });
    expect(addRes.ok).toBe(true);
    expect(state.notes.value).toHaveLength(2);

    const toggled = await state.togglePin('n-2');
    expect(toggled.pinned).toBe(true);
    expect(state.notes.value[0].pinned).toBe(true);

    const deleted = await state.deleteNote('n-2');
    expect(deleted).toBe(true);
    expect(state.notes.value).toHaveLength(1);
  });

  it('shows Bootstrap alert and preserves form data in App when server fails', async () => {
    vi.stubEnv('VITE_API_URL', '/api');

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(createJsonResponse([], 200))
      .mockResolvedValueOnce(
        createJsonResponse({ error: 'Сервер временно недоступен' }, 503)
      );

    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.find('[data-testid="storage-mode-badge"]').text()).toBe('Сервер');
    expect(wrapper.text()).toContain('Заметок пока нет');

    const newBtn = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Новая заметка'));
    await newBtn.trigger('click');

    await wrapper.find('#note-title').setValue('Важный черновик');
    await wrapper.find('#note-content').setValue('Текст не должен потеряться');
    await wrapper.find('#note-category').setValue('work');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    const alert = wrapper.find('[role="alert"]');
    expect(alert.exists()).toBe(true);
    expect(alert.text()).toContain('Сервер временно недоступен');

    expect(wrapper.find('form').exists()).toBe(true);
    expect(wrapper.find('#note-title').element.value).toBe('Важный черновик');
    expect(wrapper.find('#note-content').element.value).toBe('Текст не должен потеряться');
  });
});
