<script setup>
import { CATEGORIES, SORT_OPTIONS, STATUS_FILTERS } from '../constants/notes.js';

defineProps({
  search: {
    type: String,
    default: '',
  },
  category: {
    type: String,
    default: 'all',
  },
  status: {
    type: String,
    default: 'all',
  },
  sortBy: {
    type: String,
    default: 'newest',
  },
});

const emit = defineEmits([
  'update:search',
  'update:category',
  'update:status',
  'update:sortBy',
  'reset',
]);
</script>

<template>
  <aside class="card shadow-sm" aria-label="Фильтры и сортировка">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
      <h2 class="h6 mb-0 text-uppercase text-body-secondary fw-semibold">
        Фильтры и сортировка
      </h2>
      <button
        type="button"
        class="btn btn-link btn-sm text-decoration-none p-0"
        @click="emit('reset')"
      >
        Сбросить фильтры
      </button>
    </div>

    <div class="card-body">
      <div class="mb-3">
        <label for="filter-search" class="form-label fw-medium">Поиск</label>
        <input
          id="filter-search"
          type="search"
          class="form-control"
          placeholder="По заголовку или тексту..."
          :value="search"
          @input="emit('update:search', $event.target.value)"
        />
      </div>

      <div class="mb-3">
        <label for="filter-category" class="form-label fw-medium">Категория</label>
        <select
          id="filter-category"
          class="form-select"
          :value="category"
          @change="emit('update:category', $event.target.value)"
        >
          <option value="all">Все категории</option>
          <option
            v-for="item in CATEGORIES"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </option>
        </select>
      </div>

      <div class="mb-3">
        <span class="form-label fw-medium d-block">Статус</span>
        <div class="d-flex flex-column gap-1">
          <div
            v-for="item in STATUS_FILTERS"
            :key="item.value"
            class="form-check"
          >
            <input
              :id="`status-${item.value}`"
              type="radio"
              name="status-filter"
              class="form-check-input"
              :value="item.value"
              :checked="status === item.value"
              @change="emit('update:status', item.value)"
            />
            <label class="form-check-label" :for="`status-${item.value}`">
              {{ item.label }}
            </label>
          </div>
        </div>
      </div>

      <div>
        <label for="filter-sort" class="form-label fw-medium">Сортировка</label>
        <select
          id="filter-sort"
          class="form-select"
          :value="sortBy"
          @change="emit('update:sortBy', $event.target.value)"
        >
          <option
            v-for="item in SORT_OPTIONS"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </option>
        </select>
      </div>
    </div>
  </aside>
</template>
