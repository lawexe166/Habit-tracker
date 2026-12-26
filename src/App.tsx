import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Lock } from 'lucide-react';
import { CoverAndClock } from './components/CoverAndClock';
import { Header } from './components/Header';
import { HabitTable } from './components/HabitTable';
import { MonthlyProgress } from './components/MonthlyProgress';
import { GoalsSection } from './components/GoalsSection';
import { MusicLibrary } from './components/MusicLibrary';
import { GpaManager } from './components/GpaManager';
import { VinylPlayer } from './components/VinylPlayer';
import { ReminderButton } from './components/ReminderButton';
import { LockScreen, clearUnlockedSession } from './components/LockScreen';
import { Habit, Goal, CompletionMap, TrackerState } from './types';
import { supabase } from './lib/supabase';
import {
  INITIAL_HABITS,
  INITIAL_GOALS,
} from './data/initialData';

const STORAGE_KEY = 'notion-habit-tracker-v3';

function loadInitialState(): TrackerState {
  try {
    localStorage.removeItem('notion-habit-tracker-v1');
    localStorage.removeItem('notion-habit-tracker-v2');
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as TrackerState;
    }
  } catch {
    // Fallback to initial data
  }
  return {
    habits: INITIAL_HABITS,
    completions: {},
    goals: INITIAL_GOALS,
  };
}

export function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activePage, setActivePage] = useState<'habits' | 'music' | 'gpa'>('habits');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [state, setState] = useState<TrackerState>(loadInitialState);
  const hasLoadedRemote = useRef(false);

  const handleUnlock = useCallback(() => {
    setIsUnlocked(true);
  }, []);

  const handleLock = () => {
    clearUnlockedSession();
    setIsUnlocked(false);
  };

  // Load from Supabase only after unlocked
  useEffect(() => {
    if (!isUnlocked) return;
    if (!supabase) {
      hasLoadedRemote.current = true;
      return;
    }
    supabase
      .from('tracker_state')
      .select('data')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.data) {
          setState(data.data as TrackerState);
        }
        hasLoadedRemote.current = true;
      });
  }, [isUnlocked]);

  useEffect(() => {
    if (!isUnlocked) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
    if (supabase && hasLoadedRemote.current) {
      supabase
        .from('tracker_state')
        .upsert({ id: 'default', data: state, updated_at: new Date().toISOString() })
        .then(() => {});
    }
  }, [state, isUnlocked]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const completionRate = useMemo(() => {
    const totalCells = state.habits.length * daysInMonth;
    if (totalCells === 0) return 0;

    let doneCells = 0;
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    state.habits.forEach((h) => {
      for (let d = 1; d <= daysInMonth; d++) {
        const key = `${h.id}:${prefix}${String(d).padStart(2, '0')}`;
        if (state.completions[key]) doneCells++;
      }
    });
    return Math.round((doneCells / totalCells) * 100);
  }, [state.habits, state.completions, year, month, daysInMonth]);

  const handlePrevMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToggleHabit = (habitId: string, dateStr: string) => {
    const key = `${habitId}:${dateStr}`;
    setState((prev) => {
      const nextCompletions: CompletionMap = { ...prev.completions };
      if (nextCompletions[key]) {
        delete nextCompletions[key];
      } else {
        nextCompletions[key] = true;
      }
      return { ...prev, completions: nextCompletions };
    });
  };

  const handleAddHabit = (name: string, emoji: string) => {
    const newHabit: Habit = {
      id: `h-${Date.now()}`,
      name,
      emoji,
    };
    setState((prev) => ({
      ...prev,
      habits: [...prev.habits, newHabit],
    }));
  };

  const handleUpdateHabit = (id: string, name: string, emoji: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, name, emoji } : h)),
    }));
  };

  const handleDeleteHabit = (id: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  };

  const handleToggleGoal = (id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, completed: !g.completed } : g
      ),
    }));
  };

  const handleAddGoal = (
    title: string,
    emoji: string,
    type: 'weekly' | 'monthly'
  ) => {
    const newGoal: Goal = {
      id: `g-${Date.now()}`,
      title,
      emoji,
      completed: false,
      type,
    };
    setState((prev) => ({
      ...prev,
      goals: [...prev.goals, newGoal],
    }));
  };

  if (!isUnlocked) {
    return <LockScreen onUnlock={handleUnlock} />;
  }

  return (
    <div className="min-h-screen py-8 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex bg-[#FBFAF6]/90 backdrop-blur-sm border border-[#E2DDD2] rounded-[10px] p-1 shadow-[0_1px_3px_rgba(28,26,23,0.04)]">
            <button
              type="button"
              onClick={() => setActivePage('habits')}
              className={`font-label text-[11px] px-4 py-1.5 rounded-[7px] transition-colors cursor-pointer ${
                activePage === 'habits'
                  ? 'bg-[#B5482E] text-[#FBFAF6] font-medium'
                  : 'text-[#8F8A80] hover:text-[#1C1A17]'
              }`}
            >
              HABITS
            </button>
            <button
              type="button"
              onClick={() => setActivePage('music')}
              className={`font-label text-[11px] px-4 py-1.5 rounded-[7px] transition-colors cursor-pointer ${
                activePage === 'music'
                  ? 'bg-[#B5482E] text-[#FBFAF6] font-medium'
                  : 'text-[#8F8A80] hover:text-[#1C1A17]'
              }`}
            >
              MUSIC (MP3)
            </button>
            <button
              type="button"
              onClick={() => setActivePage('gpa')}
              className={`font-label text-[11px] px-4 py-1.5 rounded-[7px] transition-colors cursor-pointer ${
                activePage === 'gpa'
                  ? 'bg-[#B5482E] text-[#FBFAF6] font-medium'
                  : 'text-[#8F8A80] hover:text-[#1C1A17]'
              }`}
            >
              GPA
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ReminderButton />
            <button
              type="button"
              onClick={handleLock}
              aria-label="Lock app"
              title="Khóa app"
              className="inline-flex items-center gap-1.5 bg-[#FBFAF6]/90 backdrop-blur-sm border border-[#E2DDD2] rounded-[10px] px-3 py-1.5 font-label text-[10px] text-[#8F8A80] hover:text-[#B5482E] hover:border-[#B5482E]/50 shadow-[0_1px_3px_rgba(28,26,23,0.04)] transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>LOCK</span>
            </button>
            <CoverAndClock />
          </div>
        </div>

        {activePage === 'music' ? (
          <MusicLibrary />
        ) : activePage === 'gpa' ? (
          <GpaManager />
        ) : (
          <>
            <Header
              currentDate={currentDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              completionRate={completionRate}
            />

            <HabitTable
              habits={state.habits}
              completions={state.completions}
              year={year}
              month={month}
              daysInMonth={daysInMonth}
              onToggle={handleToggleHabit}
              onAddHabit={handleAddHabit}
              onUpdateHabit={handleUpdateHabit}
              onDeleteHabit={handleDeleteHabit}
            />

            <MonthlyProgress
              habits={state.habits}
              completions={state.completions}
              year={year}
              month={month}
              daysInMonth={daysInMonth}
              completionRate={completionRate}
            />

            <GoalsSection
              goals={state.goals}
              onToggleGoal={handleToggleGoal}
              onAddGoal={handleAddGoal}
            />
          </>
        )}
      </div>

      <VinylPlayer onOpenMusicTab={() => setActivePage('music')} />
    </div>
  );
}

export default App;
