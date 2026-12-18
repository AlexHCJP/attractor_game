export const RUNNER_HERO = 'sultan';

// The game in order. `scene` is a Phaser scene key; `data` goes to its init().
export const LEVELS = [
  { key: 'intro', scene: 'Intro', title: 'Знакомство' },
  { key: 'runner', scene: 'Runner', title: 'Опоздание' },
  { key: 'student', scene: 'Battle', title: 'Злой студент', data: { battle: 'student' } },
  { key: 'elder', scene: 'Battle', title: 'Вечный старец', data: { battle: 'elder' } },
  { key: 'blackout', scene: 'Blackout', title: 'Отключение света' },
  { key: 'twoStudents', scene: 'Battle', title: 'Двое из ларца', data: { battle: 'twoStudents' } },
  { key: 'lunch', scene: 'Lunch', title: 'Обед' },
  { key: 'passport', scene: 'Passport', title: 'Приёмная комиссия' },
  { key: 'smoking', scene: 'Battle', title: 'Курилка', data: { battle: 'smoking' } },
  { key: 'support', scene: 'Support', title: 'Саппорт' },
  { key: 'alley', scene: 'Alley', title: 'Аллея героев' },
  { key: 'boss', scene: 'Battle', title: 'Босс: 2026', data: { battle: 'boss2026' } },
  { key: 'finale', scene: 'Finale', title: '2027' },
];
