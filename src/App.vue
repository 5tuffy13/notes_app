<script setup>
import { computed, reactive, ref } from 'vue';
import NoteFilters from './components/NoteFilters.vue';
import NoteForm from './components/NoteForm.vue';
import NotesList from './components/NotesList.vue';
import { useNotes } from './composables/useNotes.js';
import { filterAndSortNotes } from './utils/filterAndSortNotes.js';

const { notes, counts, addNote, updateNote, deleteNote, toggleArchive, togglePin } = useNotes();

const filters = reactive({
  search: '',
  category: 'all',
  status: 'all',
  sortBy: 'newest',
});

const isFormOpen = ref(false);
const editingNote = ref(null);

const filteredNotes = computed(() => filterAndSortNotes(notes.value, filters));

function openCreateForm() {
  editingNote.value = null;
  isFormOpen.value = true;
}

function openEditForm(note) {
  editingNote.value = note;
  isFormOpen.value = true;
}

function closeForm() {
  isFormOpen.value = false;
  editingNote.value = null;
}

function handleFormSubmit(payload) {
  if (editingNote.value) {
    const result = updateNote(editingNote.value.id, payload);
    if (result.ok) {
      closeForm();
    }
    return;
  }

  const result = addNote(payload);
  if (result.ok) {
    closeForm();
  }
}

function handleDelete(id) {
  deleteNote(id);
  if (editingNote.value && editingNote.value.id === id) {
    closeForm();
  }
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
            <div class="d-flex flex-wrap gap-2 small text-body-secondary">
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
            @submit="handleFormSubmit"
            @cancel="closeForm"
          />

          <NotesList
            :notes="filteredNotes"
            :total-count="counts.total"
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
