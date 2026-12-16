import {
  CATEGORIES,
  CONTENT_MAX_LENGTH,
  PRIORITIES,
  TAGS,
  TITLE_MAX_LENGTH,
} from '../constants/notes.js';

const VALID_CATEGORIES = new Set(CATEGORIES.map((c) => c.value));
const VALID_PRIORITIES = new Set(PRIORITIES.map((p) => p.value));
const VALID_TAGS = new Set(TAGS.map((t) => t.value));

/**
 * Validate and normalize a note payload before creating or updating a note.
 * @param {Record<string, unknown>} input
 * @returns {{ valid: boolean, errors: Record<string, string>, sanitized: object }}
 */
export function validateNote(input = {}) {
  const safeInput =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const errors = {};

  const title = typeof safeInput.title === 'string' ? safeInput.title.trim() : '';
  const content = typeof safeInput.content === 'string' ? safeInput.content.trim() : '';
  const category = typeof safeInput.category === 'string' ? safeInput.category : '';
  const priority =
    typeof safeInput.priority === 'string' && VALID_PRIORITIES.has(safeInput.priority)
      ? safeInput.priority
      : 'medium';

  if (!title) {
    errors.title = 'Введите заголовок заметки';
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Заголовок не должен превышать ${TITLE_MAX_LENGTH} символов`;
  }

  if (!content) {
    errors.content = 'Введите текст заметки';
  } else if (content.length > CONTENT_MAX_LENGTH) {
    errors.content = `Текст заметки не должен превышать ${CONTENT_MAX_LENGTH} символов`;
  }

  if (!VALID_CATEGORIES.has(category)) {
    errors.category = 'Выберите категорию';
  }

  const rawTags = Array.isArray(safeInput.tags) ? safeInput.tags : [];
  const tags = [...new Set(rawTags.filter((tag) => VALID_TAGS.has(tag)))];

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      title,
      content,
      category,
      priority,
      tags,
      pinned: Boolean(safeInput.pinned),
    },
  };
}
