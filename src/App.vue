<script setup>
import { computed, reactive, ref } from 'vue';
import NoteFilters from './components/NoteFilters.vue';
import NoteForm from './components/NoteForm.vue';
import NotesList from './components/NotesList.vue';
import { useNotes } from './composables/useNotes.js';
import { filterAndSortNotes } from './utils/filterAndSortNotes.js';

const {
  notes,
  counts,
  loading,
  error,
  storageMode,
  clearError,
  addNote,
  updateNote,
  deleteNote,
  toggleArchive,
  togglePin,
} = useNotes();

const filters = reactive({
  search: '',
  category: 'all',
  status: 'all',
  sortBy: 'newest',
});

const isFormOpen = ref(false);
const editingNote = ref(null);
const isSubmitting = ref(false);
const formServerErrors = ref(null);

const filteredNotes = computed(() => filterAndSortNotes(notes.value, filters));

function openCreateForm() {
  editingNote.value = null;
  formServerErrors.value = null;
  isFormOpen.value = true;
}

function openEditForm(note) {
  editingNote.value = note;
  formServerErrors.value = null;
  isFormOpen.value = true;
}

function closeForm() {
  isFormOpen.value = false;
  editingNote.value = null;
  formServerErrors.value = null;
}

function resolveMaybePromise(maybePromise, onSettled) {
  if (maybePromise && typeof maybePromise.then === 'function') {
    isSubmitting.value = true;
    return maybePromise
      .then((result) => {
        onSettled(result);
        return result;
      })
      .finally(() => {
        isSubmitting.value = false;
      });
  }
  onSettled(maybePromise);
  return maybePromise;
}

function handleFormSubmit(payload) {
  formServerErrors.value = null;
  const action = editingNote.value
    ? updateNote(editingNote.value.id, payload)
    : addNote(payload);

  return resolveMaybePromise(action, (result) => {
    if (result?.ok) {
      closeForm();
    } else if (result?.errors) {
      formServerErrors.value = { ...result.errors };
    }
  });
}

function handleDelete(id) {
  const result = deleteNote(id);
  if (result && typeof result.then === 'function') {
    return result.then((deleted) => {
      if (deleted && editingNote.value && editingNote.value.id === id) {
        closeForm();
      }
      return deleted;
    });
  }

  if (result && editingNote.value && editingNote.value.id === id) {
    closeForm();
  }
  return result;
}

function resetFilters() {
  filters.search = '';
  filters.category = 'all';
  filters.status = 'all';
  filters.sortBy = 'newest';
}
</script>

<template>
  <div class="min-vh-100 d-flex flex-column">
    <header class="bg-white border-bottom sticky-top">
      <div class="container py-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h1 class="h3 mb-1 fw-bold">Заметки</h1>
            <div class="d-flex flex-wrap align-items-center gap-2 small text-body-secondary">
              <span class="badge text-bg-light border text-dark">
                Всего: {{ counts.total }}
              </span>
              <span class="badge text-bg-light border text-dark">
                Активных: {{ counts.active }}
              </span>
              <span class="badge text-bg-light border text-dark">
                В архиве: {{ counts.archived }}
              </span>
              <span class="badge text-bg-light border text-dark">
                Закреплённых: {{ counts.pinned }}
              </span>
              <span
                class="badge"
                :class="storageMode === 'remote' ? 'text-bg-primary' : 'text-bg-secondary'"
                data-testid="storage-mode-badge"
              >
                {{ storageMode === 'remote' ? 'Сервер' : 'Локально' }}
              </span>
              <span
                v-if="loading"
                class="badge text-bg-info d-inline-flex align-items-center gap-1"
                role="status"
              >
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                <span>Загрузка...</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            class="btn btn-primary"
            @click="openCreateForm"
          >
            Новая заметка
          </button>
        </div>
      </div>
    </header>

    <main class="container py-4 flex-grow-1">
      <div
        v-if="error"
        class="alert alert-danger alert-dismissible fade show mb-4"
        role="alert"
      >
        <span>{{ error }}</span>
        <button
          type="button"
          class="btn-close"
          aria-label="Закрыть уведомление об ошибке"
          @click="clearError"
        ></button>
      </div>

      <div class="row g-4 align-items-start">
        <div class="col-12 col-lg-4">
          <NoteFilters
            v-model:search="filters.search"
            v-model:category="filters.category"
            v-model:status="filters.status"
            v-model:sortBy="filters.sortBy"
            @reset="resetFilters"
          />
        </div>

        <div class="col-12 col-lg-8">
          <NoteForm
            v-if="isFormOpen"
            :note="editingNote"
            :submitting="isSubmitting"
            :server-errors="formServerErrors"
            @submit="handleFormSubmit"
            @cancel="closeForm"
          />

          <NotesList
            :notes="filteredNotes"
            :total-count="counts.total"
            :loading="loading"
            @edit="openEditForm"
            @toggle-archive="toggleArchive"
            @toggle-pin="togglePin"
            @delete="handleDelete"
          />
        </div>
      </div>
    </main>
  </div>
</template>
