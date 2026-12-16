/**
 * Create initial demo notes populated on first application launch.
 * @returns {Array<object>}
 */
export function createSeedNotes() {
  return [
    {
      id: 'seed-note-1',
      title: 'Подготовить план релиза на пятницу',
      content:
        '1. Проверить список задач в трекере.\n2. Прогнать регрессионное тестирование.\n3. Обновить журнал изменений перед деплоем.',
      category: 'work',
      priority: 'high',
      tags: ['urgent', 'important'],
      pinned: true,
      archived: false,
      createdAt: '2026-12-15T10:30:00.000Z',
      updatedAt: '2026-12-15T10:30:00.000Z',
    },
    {
      id: 'seed-note-2',
      title: 'Конспект по структурам данных',
      content:
        'Разобрать балансировку АВЛ-деревьев и сравнить сложность поиска с красно-чёрным деревом.\nУточнить примеры на следующей лекции.',
      category: 'study',
      priority: 'medium',
      tags: ['question'],
      pinned: false,
      archived: false,
      createdAt: '2026-12-14T15:15:00.000Z',
      updatedAt: '2026-12-14T16:00:00.000Z',
    },
    {
      id: 'seed-note-3',
      title: 'Маршрут велопрогулки вдоль набережной',
      content:
        'Проверить расписание проката и выбрать кофейню для остановки на обратном пути.',
      category: 'ideas',
      priority: 'low',
      tags: ['idea'],
      pinned: false,
      archived: true,
      createdAt: '2026-12-10T09:00:00.000Z',
      updatedAt: '2026-12-12T18:45:00.000Z',
    },
  ];
}
