<script setup>
import { computed, reactive, watch } from 'vue';
import {
  CATEGORIES,
  CONTENT_MAX_LENGTH,
  PRIORITIES,
  TAGS,
  TITLE_MAX_LENGTH,
} from '../constants/notes.js';
import { validateNote } from '../utils/validateNote.js';

const props = defineProps({
  note: {
    type: Object,
    default: null,
  },
  submitting: {
    type: Boolean,
    default: false,
  },
  serverErrors: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['submit', 'cancel']);

const form = reactive({
  title: '',
  content: '',
  category: 'study',
  priority: 'medium',
  tags: [],
  pinned: false,
});

const errors = reactive({
  title: '',
  content: '',
  category: '',
});

const isEditMode = computed(() => Boolean(props.note));

function clearErrors() {
  errors.title = '';
  errors.content = '';
  errors.category = '';
}

function populateForm(sourceNote) {
  if (sourceNote) {
    form.title = sourceNote.title ?? '';
    form.content = sourceNote.content ?? '';
    form.category = sourceNote.category ?? 'study';
    form.priority = sourceNote.priority ?? 'medium';
    form.tags = Array.isArray(sourceNote.tags) ? [...sourceNote.tags] : [];
    form.pinned = Boolean(sourceNote.pinned);
  } else {
    form.title = '';
    form.content = '';
    form.category = 'study';
    form.priority = 'medium';
    form.tags = [];
    form.pinned = false;
  }
  clearErrors();
}

watch(
  () => props.note,
  (nextNote) => {
    populateForm(nextNote);
  },
  { immediate: true }
);

watch(
  () => props.serverErrors,
  (nextErrors) => {
    if (!nextErrors) {
      return;
    }
    errors.title = nextErrors.title || '';
    errors.content = nextErrors.content || '';
    errors.category = nextErrors.category || '';
  }
);

function handleSubmit() {
  clearErrors();
  const result = validateNote({
    title: form.title,
    content: form.content,
    category: form.category,
    priority: form.priority,
    tags: form.tags,
    pinned: form.pinned,
  });

  if (!result.valid) {
    errors.title = result.errors.title || '';
    errors.content = result.errors.content || '';
    errors.category = result.errors.category || '';
    return;
  }

  emit('submit', result.sanitized);
}
</script>

<template>
  <section class="card shadow-sm mb-4" aria-label="Форма заметки">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
      <h2 class="h5 mb-0">
        {{ isEditMode ? 'Редактировать заметку' : 'Новая заметка' }}
      </h2>
      <button
        type="button"
        class="btn-close"
        aria-label="Закрыть форму"
        @click="$emit('cancel')"
      ></button>
    </div>

    <div class="card-body">
      <form novalidate @submit.prevent="handleSubmit">
        <div class="mb-3">
          <div class="d-flex justify-content-between align-items-baseline">
            <label for="note-title" class="form-label fw-medium">Заголовок</label>
            <small class="text-body-secondary">
              {{ form.title.trim().length }} / {{ TITLE_MAX_LENGTH }}
            </small>
          </div>
          <input
            id="note-title"
            v-model="form.title"
            type="text"
            class="form-control"
            :class="{ 'is-invalid': errors.title }"
            placeholder="Например: План подготовки к выступлению"
            required
          />
          <div v-if="errors.title" class="invalid-feedback">
            {{ errors.title }}
          </div>
        </div>

        <div class="mb-3">
          <div class="d-flex justify-content-between align-items-baseline">
            <label for="note-content" class="form-label fw-medium">Текст заметки</label>
            <small
              :class="
                form.content.length > CONTENT_MAX_LENGTH
                  ? 'text-danger fw-medium'
                  : 'text-body-secondary'
              "
            >
              {{ form.content.length }} / {{ CONTENT_MAX_LENGTH }}
            </small>
          </div>
          <textarea
            id="note-content"
            v-model="form.content"
            rows="4"
            class="form-control"
            :class="{ 'is-invalid': errors.content }"
            placeholder="Введите текст заметки..."
            required
          ></textarea>
          <div v-if="errors.content" class="invalid-feedback">
            {{ errors.content }}
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-12 col-md-6">
            <label for="note-category" class="form-label fw-medium">Категория</label>
            <select
              id="note-category"
              v-model="form.category"
              class="form-select"
              :class="{ 'is-invalid': errors.category }"
              required
            >
              <option
                v-for="item in CATEGORIES"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </option>
            </select>
            <div v-if="errors.category" class="invalid-feedback">
              {{ errors.category }}
            </div>
          </div>

          <div class="col-12 col-md-6">
            <span class="form-label fw-medium d-block">Приоритет</span>
            <div class="d-flex flex-wrap gap-3 pt-1">
              <div
                v-for="item in PRIORITIES"
                :key="item.value"
                class="form-check"
              >
                <input
                  :id="`priority-${item.value}`"
                  v-model="form.priority"
                  type="radio"
                  name="note-priority"
                  class="form-check-input"
                  :value="item.value"
                />
                <label class="form-check-label" :for="`priority-${item.value}`">
                  {{ item.label }}
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="mb-3">
          <span class="form-label fw-medium d-block">Теги</span>
          <div class="d-flex flex-wrap gap-3">
            <div
              v-for="tag in TAGS"
              :key="tag.value"
              class="form-check"
            >
              <input
                :id="`tag-${tag.value}`"
                v-model="form.tags"
                type="checkbox"
                class="form-check-input"
                :value="tag.value"
              />
              <label class="form-check-label" :for="`tag-${tag.value}`">
                {{ tag.label }}
              </label>
            </div>
          </div>
        </div>

        <div class="mb-4">
          <div class="form-check">
            <input
              id="note-pinned"
              v-model="form.pinned"
              type="checkbox"
              class="form-check-input"
            />
            <label class="form-check-label" for="note-pinned">
              Закрепить заметку
            </label>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 justify-content-end">
          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="submitting"
            @click="$emit('cancel')"
          >
            Отмена
          </button>
          <button type="submit" class="btn btn-primary" :disabled="submitting">
            <span
              v-if="submitting"
              class="spinner-border spinner-border-sm me-1"
              aria-hidden="true"
            ></span>
            {{ isEditMode ? 'Сохранить изменения' : 'Сохранить' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>
