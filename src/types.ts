export interface Habit {
  id: string;
  name: string;
  emoji: string;
}

export interface Goal {
  id: string;
  emoji: string;
  title: string;
  completed: boolean;
  type: 'weekly' | 'monthly';
}

export type CompletionMap = Record<string, boolean>; // key: `${habitId}:${YYYY-MM-DD}`

export interface TrackerState {
  habits: Habit[];
  completions: CompletionMap;
  goals: Goal[];
}
