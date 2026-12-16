import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.vue';

describe('App smoke tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders header, counters, filters, and seeded notes on initial load', () => {
    const wrapper = mount(App);

    expect(wrapper.find('h1').text()).toBe('Заметки');
    expect(wrapper.text()).toContain('Всего: 3');
    expect(wrapper.findAll('article.note-card')).toHaveLength(3);
  });

  it('creates a new note through the inline form and updates the list', async () => {
    const wrapper = mount(App);

    const newNoteBtn = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Новая заметка'));
    await newNoteBtn.trigger('click');

    await wrapper.find('#note-title').setValue('Тестовая заметка');
    await wrapper.find('#note-content').setValue('Содержимое тестовой заметки');
    await wrapper.find('#note-category').setValue('personal');
    await wrapper.find('form').trigger('submit.prevent');

    expect(wrapper.text()).toContain('Всего: 4');
    expect(wrapper.text()).toContain('Тестовая заметка');
  });

  it('filters notes via search and status controls and deletes with confirm', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const wrapper = mount(App);

    await wrapper.find('#filter-search').setValue('релиза');
    expect(wrapper.findAll('article.note-card')).toHaveLength(1);
    expect(wrapper.text()).toContain('Подготовить план релиза на пятницу');

    await wrapper.find('#filter-search').setValue('');
    await wrapper.find('#status-archived').setValue(true);
    expect(wrapper.findAll('article.note-card')).toHaveLength(1);
    expect(wrapper.text()).toContain('Маршрут велопрогулки');

    const deleteBtn = wrapper
      .findAll('button')
      .find((btn) => btn.text() === 'Удалить');
    await deleteBtn.trigger('click');

    expect(confirmSpy).toHaveBeenCalledOnce();
    expect(wrapper.text()).toContain('Всего: 2');
    confirmSpy.mockRestore();
  });
});
