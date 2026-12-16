import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import NoteForm from '../src/components/NoteForm.vue';

describe('NoteForm', () => {
  it('renders text input, textarea, select, radio buttons, and checkboxes', () => {
    const wrapper = mount(NoteForm);

    expect(wrapper.find('input[type="text"]').exists()).toBe(true);
    expect(wrapper.find('textarea').exists()).toBe(true);
    expect(wrapper.find('select').exists()).toBe(true);
    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(3);
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(5);
  });

  it('submits valid input with trimmed values, selected priority, and toggled checkboxes', async () => {
    const wrapper = mount(NoteForm);

    await wrapper.find('#note-title').setValue('  Подготовка отчёта  ');
    await wrapper.find('#note-content').setValue('  Собрать метрики за квартал  ');
    await wrapper.find('#note-category').setValue('work');
    await wrapper.find('#priority-high').setValue(true);
    await wrapper.find('#tag-urgent').setValue(true);
    await wrapper.find('#tag-important').setValue(true);
    await wrapper.find('#note-pinned').setValue(true);

    await wrapper.find('form').trigger('submit.prevent');

    const emitted = wrapper.emitted('submit');
    expect(emitted).toBeTruthy();
    expect(emitted[0][0]).toEqual({
      title: 'Подготовка отчёта',
      content: 'Собрать метрики за квартал',
      category: 'work',
      priority: 'high',
      tags: ['urgent', 'important'],
      pinned: true,
    });
  });

  it('shows validation errors and does not emit submit when required fields are empty', async () => {
    const wrapper = mount(NoteForm);

    await wrapper.find('form').trigger('submit.prevent');

    expect(wrapper.emitted('submit')).toBeFalsy();
    expect(wrapper.text()).toContain('Введите заголовок заметки');
    expect(wrapper.text()).toContain('Введите текст заметки');
  });

  it('populates fields in edit mode and switches submit button label', () => {
    const wrapper = mount(NoteForm, {
      props: {
        note: {
          id: 'n-1',
          title: 'Редактируемая запись',
          content: 'Исходный текст',
          category: 'ideas',
          priority: 'low',
          tags: ['idea'],
          pinned: true,
        },
      },
    });

    expect(wrapper.find('#note-title').element.value).toBe('Редактируемая запись');
    expect(wrapper.find('#note-content').element.value).toBe('Исходный текст');
    expect(wrapper.find('#note-category').element.value).toBe('ideas');
    expect(wrapper.find('#priority-low').element.checked).toBe(true);
    expect(wrapper.find('#tag-idea').element.checked).toBe(true);
    expect(wrapper.find('#note-pinned').element.checked).toBe(true);
    expect(wrapper.find('button[type="submit"]').text()).toBe('Сохранить изменения');
  });
});
