import { useState } from 'react';
import { Check, Plus, X, Trash2 } from 'lucide-react';
import { Habit, CompletionMap } from '../types';

interface HabitTableProps {
  habits: Habit[];
  completions: CompletionMap;
  year: number;
  month: number;
  daysInMonth: number;
  onToggle: (habitId: string, dateStr: string) => void;
  onAddHabit: (name: string, emoji: string) => void;
  onUpdateHabit: (id: string, name: string, emoji: string) => void;
  onDeleteHabit: (id: string) => void;
}

export function HabitTable({
  habits,
  completions,
  year,
  month,
  daysInMonth,
  onToggle,
  onAddHabit,
  onUpdateHabit,
  onDeleteHabit,
}: HabitTableProps) {
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('');

  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('✨');

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
  const todayDate = today.getDate();

  const startDay = isCurrentMonth ? todayDate : 1;
  const days = Array.from(
    { length: daysInMonth - startDay + 1 },
    (_, i) => startDay + i
  );

  const formatDateKey = (day: number) =>
    `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const openModal = (habit: Habit) => {
    setEditingHabit(habit);
    setEditName(habit.name);
    setEditEmoji(habit.emoji);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabit || !editName.trim()) return;
    onUpdateHabit(editingHabit.id, editName.trim(), editEmoji.trim() || '✨');
    setEditingHabit(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddHabit(newName.trim(), newEmoji.trim() || '✨');
    setNewName('');
    setNewEmoji('✨');
    setIsAdding(false);
  };

  return (
    <section className="bg-[#FBFAF6] border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] overflow-hidden mb-8">
      <div className="px-5 py-4 border-b border-[#E2DDD2] flex items-center justify-between">
        <h2 className="font-serif text-xl font-medium text-[#1C1A17]">My Habits</h2>
        <span className="font-label text-[11px] text-[#8F8A80]">
          {habits.length} HABITS · {daysInMonth} DAYS
        </span>
      </div>

      <div className="overflow-x-auto habit-scroll">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2DDD2] bg-[#F4F1EA]/50">
              <th className="sticky left-0 z-10 bg-[#FBFAF6] px-5 py-2.5 min-w-[230px] sm:min-w-[260px] border-r border-[#E2DDD2] font-label text-[11px] font-medium text-[#8F8A80]">
                HABIT
              </th>
              {days.map((day) => {
                const isToday = isCurrentMonth && day === todayDate;
                return (
                  <th
                    key={day}
                    className={`px-1.5 py-2.5 text-center min-w-[36px] font-label text-[11px] font-medium ${
                      isToday
                        ? 'bg-[#E9D9D2]/60 text-[#B5482E] font-semibold'
                        : 'text-[#8F8A80]'
                    }`}
                  >
                    {String(day).padStart(2, '0')}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {habits.map((habit) => (
              <tr
                key={habit.id}
                className="group border-b border-[#E2DDD2]/70 last:border-b-0 hover:bg-[#F4F1EA]/40 transition-colors"
              >
                <td className="sticky left-0 z-10 bg-[#FBFAF6] group-hover:bg-[#F8F5EE] px-5 py-3 border-r border-[#E2DDD2] transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base shrink-0">{habit.emoji}</span>
                      <span className="font-serif text-[15px] text-[#1C1A17] truncate">
                        {habit.name}
                      </span>
                    </div>
                    <button
                      onClick={() => openModal(habit)}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 font-label text-[10px] px-2 py-0.5 rounded-[6px] border border-[#E2DDD2] bg-[#FBFAF6] text-[#8F8A80] hover:text-[#1C1A17] hover:border-[#1C1A17]/30 transition-all shrink-0 cursor-pointer"
                    >
                      OPEN
                    </button>
                  </div>
                </td>

                {days.map((day) => {
                  const dateKey = formatDateKey(day);
                  const checked = !!completions[`${habit.id}:${dateKey}`];
                  const isToday = isCurrentMonth && day === todayDate;

                  return (
                    <td
                      key={day}
                      className={`p-1.5 text-center ${
                        isToday ? 'bg-[#E9D9D2]/25' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggle(habit.id, dateKey)}
                        aria-label={`${habit.name} on day ${day}`}
                        className={`w-6 h-6 mx-auto rounded-[6px] border flex items-center justify-center transition-all duration-150 cursor-pointer ${
                          checked
                            ? 'bg-[#DDE7DA] border-[#4F7A4A] text-[#4F7A4A]'
                            : isToday
                            ? 'bg-[#FBFAF6] border-[#B5482E]/60 hover:border-[#B5482E]'
                            : 'bg-[#FBFAF6] border-[#E2DDD2] hover:border-[#8F8A80]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add habit row */}
      <div className="px-5 py-3 border-t border-[#E2DDD2] bg-[#FBFAF6]">
        {isAdding ? (
          <form onSubmit={handleAddSubmit} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              className="w-12 text-center bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-2 py-1.5 text-sm focus:outline-none focus:border-[#B5482E]"
              placeholder="✨"
              maxLength={4}
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New habit name..."
              autoFocus
              className="flex-1 min-w-[180px] bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-3 py-1.5 font-serif text-sm text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <button
              type="submit"
              className="font-label text-[11px] px-3 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] transition-colors cursor-pointer"
            >
              ADD
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="font-label text-[11px] px-2.5 py-1.5 rounded-[8px] text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
            >
              CANCEL
            </button>
          </form>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-1.5 font-label text-[11px] text-[#8F8A80] hover:text-[#B5482E] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ ADD HABIT</span>
          </button>
        )}
      </div>

      {/* Edit / Open Habit Modal */}
      {editingHabit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1A17]/30 backdrop-blur-[1px] p-4">
          <div className="bg-[#FBFAF6] border border-[#E2DDD2] rounded-[12px] shadow-lg w-full max-w-md p-5">
            <div className="flex items-center justify-between mb-4">
              <span className="font-label text-xs text-[#8F8A80]">EDIT HABIT</span>
              <button
                onClick={() => setEditingHabit(null)}
                className="text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editEmoji}
                  onChange={(e) => setEditEmoji(e.target.value)}
                  className="w-14 text-center bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-2 py-2 text-lg focus:outline-none focus:border-[#B5482E]"
                  maxLength={4}
                />
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-3 py-2 font-serif text-base text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteHabit(editingHabit.id);
                    setEditingHabit(null);
                  }}
                  className="flex items-center gap-1.5 font-label text-[11px] text-[#B5482E] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  DELETE
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingHabit(null)}
                    className="font-label text-[11px] px-3 py-1.5 rounded-[8px] border border-[#E2DDD2] text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    className="font-label text-[11px] px-4 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] cursor-pointer"
                  >
                    SAVE
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
