<script setup>
import NoteCard from './NoteCard.vue';

defineProps({
  notes: {
    type: Array,
    required: true,
  },
  totalCount: {
    type: Number,
    required: true,
  },
  loading: {
    type: Boolean,
    default: false,
  },
});

defineEmits(['edit', 'toggle-archive', 'toggle-pin', 'delete']);
</script>

<template>
  <section aria-label="Список заметок">
    <div
      v-if="loading && totalCount === 0"
      class="card shadow-sm text-center py-5 px-3"
      role="status"
    >
      <div class="card-body">
        <div class="spinner-border text-primary mb-3" aria-hidden="true"></div>
        <p class="h5 text-body-secondary mb-0">Загрузка заметок...</p>
      </div>
    </div>

    <div
      v-else-if="totalCount === 0"
      class="card shadow-sm text-center py-5 px-3"
    >
      <div class="card-body">
        <p class="h5 text-body-secondary mb-2">Заметок пока нет</p>
        <p class="text-body-secondary mb-0">
          Нажмите «Новая заметка», чтобы добавить первую запись.
        </p>
      </div>
    </div>

    <div
      v-else-if="notes.length === 0"
      class="card shadow-sm text-center py-5 px-3"
    >
      <div class="card-body">
        <p class="h5 text-body-secondary mb-2">Ничего не найдено по заданным фильтрам</p>
        <p class="text-body-secondary mb-0">
          Попробуйте изменить строку поиска или сбросить фильтры.
        </p>
      </div>
    </div>

    <div v-else class="d-flex flex-column gap-3">
      <NoteCard
        v-for="note in notes"
        :key="note.id"
        :note="note"
        @edit="$emit('edit', $event)"
        @toggle-archive="$emit('toggle-archive', $event)"
        @toggle-pin="$emit('toggle-pin', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </section>
</template>
