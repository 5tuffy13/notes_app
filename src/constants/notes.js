export const STORAGE_KEY = 'notes-app:v1';

export const TITLE_MAX_LENGTH = 120;
export const CONTENT_MAX_LENGTH = 2000;

export const CATEGORIES = [
  { value: 'study', label: 'Учёба' },
  { value: 'work', label: 'Работа' },
  { value: 'personal', label: 'Личное' },
  { value: 'ideas', label: 'Идеи' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Низкий', badgeClass: 'text-bg-secondary', weight: 1 },
  { value: 'medium', label: 'Средний', badgeClass: 'text-bg-warning', weight: 2 },
  { value: 'high', label: 'Высокий', badgeClass: 'text-bg-danger', weight: 3 },
];

export const TAGS = [
  { value: 'urgent', label: 'Срочно' },
  { value: 'important', label: 'Важное' },
  { value: 'idea', label: 'Идея' },
  { value: 'question', label: 'Вопрос' },
];

export const STATUS_FILTERS = [
  { value: 'all', label: 'Все' },
  { value: 'active', label: 'Активные' },
  { value: 'archived', label: 'Архив' },
  { value: 'pinned', label: 'Закреплённые' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'oldest', label: 'Сначала старые' },
  { value: 'priority', label: 'По приоритету (высокий→низкий)' },
  { value: 'title', label: 'По заголовку (А→Я)' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((item) => [item.value, item.label])
);

export const PRIORITY_MAP = Object.fromEntries(
  PRIORITIES.map((item) => [item.value, item])
);

export const TAG_LABELS = Object.fromEntries(
  TAGS.map((item) => [item.value, item.label])
);
