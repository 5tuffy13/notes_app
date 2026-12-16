import { describe, expect, it } from 'vitest';
import { filterAndSortNotes } from '../src/utils/filterAndSortNotes.js';

const sampleNotes = [
  {
    id: '1',
    title: 'Бета-задача',
    content: 'Купить продукты на неделю',
    category: 'personal',
    priority: 'low',
    tags: [],
    pinned: false,
    archived: false,
    createdAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: '2',
    title: 'Альфа-план',
    content: 'Подготовить отчёт по проекту',
    category: 'work',
    priority: 'high',
    tags: ['urgent'],
    pinned: false,
    archived: false,
    createdAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: '3',
    title: 'Закреплённый конспект',
    content: 'Вопросы к экзамену по сетям',
    category: 'study',
    priority: 'low',
    tags: ['question'],
    pinned: true,
    archived: false,
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: '4',
    title: 'Архивная заметка',
    content: 'Старый проект дизайна',
    category: 'work',
    priority: 'medium',
    tags: ['idea'],
    pinned: false,
    archived: true,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
];

describe('filterAndSortNotes', () => {
  it('searches case-insensitively across title and content', () => {
    const result = filterAndSortNotes(sampleNotes, { search: 'ПРОЕКТ' });
    expect(result.map((n) => n.id)).toEqual(['4', '2']);
  });

  it('filters by category', () => {
    const result = filterAndSortNotes(sampleNotes, { category: 'work' });
    expect(result.map((n) => n.id)).toEqual(['4', '2']);
  });

  it('filters by status: active, archived, and pinned', () => {
    const active = filterAndSortNotes(sampleNotes, { status: 'active' });
    expect(active.map((n) => n.id)).toEqual(['3', '2', '1']);

    const archived = filterAndSortNotes(sampleNotes, { status: 'archived' });
    expect(archived.map((n) => n.id)).toEqual(['4']);

    const pinned = filterAndSortNotes(sampleNotes, { status: 'pinned' });
    expect(pinned.map((n) => n.id)).toEqual(['3']);
  });

  it('keeps pinned notes first across newest, oldest, priority, and title sorts', () => {
    const newest = filterAndSortNotes(sampleNotes, { sortBy: 'newest' });
    expect(newest.map((n) => n.id)).toEqual(['3', '4', '2', '1']);

    const oldest = filterAndSortNotes(sampleNotes, { sortBy: 'oldest' });
    expect(oldest.map((n) => n.id)).toEqual(['3', '1', '2', '4']);

    const byPriority = filterAndSortNotes(sampleNotes, { sortBy: 'priority' });
    expect(byPriority.map((n) => n.id)).toEqual(['3', '2', '4', '1']);

    const byTitle = filterAndSortNotes(sampleNotes, { sortBy: 'title' });
    expect(byTitle.map((n) => n.id)).toEqual(['3', '2', '4', '1']);
  });
});
