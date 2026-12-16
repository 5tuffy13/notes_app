<script setup>
import { computed } from 'vue';
import { CATEGORY_LABELS, PRIORITY_MAP, TAG_LABELS } from '../constants/notes.js';
import { formatDate } from '../utils/formatDate.js';

const props = defineProps({
  note: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['edit', 'toggle-archive', 'toggle-pin', 'delete']);

const categoryLabel = computed(
  () => CATEGORY_LABELS[props.note.category] || props.note.category
);

const priorityMeta = computed(
  () =>
    PRIORITY_MAP[props.note.priority] || {
      label: props.note.priority,
      badgeClass: 'text-bg-secondary',
    }
);

const createdLabel = computed(() => formatDate(props.note.createdAt));
const updatedLabel = computed(() => formatDate(props.note.updatedAt));
const hasUpdatedAt = computed(
  () => Boolean(props.note.updatedAt && props.note.updatedAt !== props.note.createdAt)
);

function getTagLabel(tagKey) {
  return TAG_LABELS[tagKey] || tagKey;
}

function handleDelete() {
  const confirmed = window.confirm('Удалить эту заметку?');
  if (confirmed) {
    emit('delete', props.note.id);
  }
}
</script>

<template>
  <article
    class="card shadow-sm note-card"
    :class="{
      'border-primary-subtle': note.pinned && !note.archived,
      'note-card--archived bg-body-tertiary opacity-75': note.archived,
    }"
  >
    <div class="card-body">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <span
            v-if="note.pinned"
            class="badge text-bg-primary"
            title="Закреплённая заметка"
          >
            Закреплено
          </span>
          <span class="badge text-bg-light border text-dark">
            {{ categoryLabel }}
          </span>
          <span class="badge" :class="priorityMeta.badgeClass">
            {{ priorityMeta.label }}
          </span>
          <span v-if="note.archived" class="badge text-bg-dark">
            В архиве
          </span>
        </div>

        <small class="text-body-secondary">
          Создано: {{ createdLabel }}
          <template v-if="hasUpdatedAt"> · Обновлено: {{ updatedLabel }}</template>
        </small>
      </div>

      <h3
        class="h5 card-title mb-2"
        :class="{ 'text-decoration-line-through text-body-secondary': note.archived }"
      >
        {{ note.title }}
      </h3>

      <p
        class="card-text note-card__content mb-3"
        :class="{ 'text-body-secondary': note.archived }"
      >
        {{ note.content }}
      </p>

      <div v-if="note.tags && note.tags.length > 0" class="d-flex flex-wrap gap-1 mb-3">
        <span
          v-for="tag in note.tags"
          :key="tag"
          class="badge rounded-pill text-bg-light border text-secondary"
        >
          #{{ getTagLabel(tag) }}
        </span>
      </div>

      <div class="d-flex flex-wrap gap-2 pt-2 border-top">
        <button
          type="button"
          class="btn btn-sm btn-outline-primary"
          @click="$emit('edit', note)"
        >
          Редактировать
        </button>
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @click="$emit('toggle-pin', note.id)"
        >
          {{ note.pinned ? 'Открепить' : 'Закрепить' }}
        </button>
        <button
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @click="$emit('toggle-archive', note.id)"
        >
          {{ note.archived ? 'Вернуть из архива' : 'В архив' }}
        </button>
        <button
          type="button"
          class="btn btn-sm btn-outline-danger ms-auto"
          @click="handleDelete"
        >
          Удалить
        </button>
      </div>
    </div>
  </article>
</template>
