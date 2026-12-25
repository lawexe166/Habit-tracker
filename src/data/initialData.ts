import { Habit, Goal, CompletionMap } from '../types';

export const INITIAL_HABITS: Habit[] = [
  { id: 'h1', name: 'Wake up at 05:00', emoji: '⏰' },
  { id: 'h2', name: 'Cold shower', emoji: '🚿' },
  { id: 'h3', name: 'No social media', emoji: '📵' },
  { id: 'h4', name: 'Reading', emoji: '📚' },
  { id: 'h5', name: 'No alcohol', emoji: '🍺' },
  { id: 'h6', name: 'Workout', emoji: '🏋️' },
  { id: 'h7', name: 'Bed before 22:00', emoji: '🛌' },
];

export const INITIAL_GOALS: Goal[] = [
  { id: 'wg1', emoji: '🏃', title: 'Run 15km total this week', completed: false, type: 'weekly' },
  { id: 'wg2', emoji: '📖', title: 'Finish 2 chapters of Deep Work', completed: false, type: 'weekly' },
  { id: 'wg3', emoji: '🥗', title: 'Meal prep for 5 weekdays', completed: true, type: 'weekly' },
  { id: 'mg1', emoji: '🎯', title: 'Maintain 80%+ habit consistency', completed: false, type: 'monthly' },
  { id: 'mg2', emoji: '✍️', title: 'Publish 4 journal reflections', completed: false, type: 'monthly' },
  { id: 'mg3', emoji: '🧘', title: 'Complete 20 meditation sessions', completed: true, type: 'monthly' },
];

export function generateSampleCompletions(year: number, month: number): CompletionMap {
  const map: CompletionMap = {};
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
  const maxDay = isCurrentMonth ? Math.min(today.getDate(), 28) : 18;

  // Deterministic pseudo-random pattern so initial chart looks realistic
  INITIAL_HABITS.forEach((habit, hIdx) => {
    for (let d = 1; d <= maxDay; d++) {
      const seed = (d * 7 + hIdx * 13) % 10;
      if (seed >= 3) {
        const key = `${habit.id}:${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        map[key] = true;
      }
    }
  });
  return map;
}
