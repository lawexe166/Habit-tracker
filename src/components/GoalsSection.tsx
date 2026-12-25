import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Goal } from '../types';

interface GoalsSectionProps {
  goals: Goal[];
  onToggleGoal: (id: string) => void;
  onAddGoal: (title: string, emoji: string, type: 'weekly' | 'monthly') => void;
}

interface GoalColumnProps {
  title: string;
  type: 'weekly' | 'monthly';
  goals: Goal[];
  onToggleGoal: (id: string) => void;
  onAddGoal: (title: string, emoji: string, type: 'weekly' | 'monthly') => void;
}

function GoalColumn({
  title,
  type,
  goals,
  onToggleGoal,
  onAddGoal,
}: GoalColumnProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newEmoji, setNewEmoji] = useState('🎯');

  const currentGoals = goals.filter((g) => !g.completed);
  const completeGoals = goals.filter((g) => g.completed);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddGoal(newTitle.trim(), newEmoji.trim() || '🎯', type);
    setNewTitle('');
    setNewEmoji('🎯');
    setIsAdding(false);
  };

  return (
    <div className="bg-[#FBFAF6] border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5 flex flex-col">
      <div className="flex items-center justify-between pb-4 border-b border-[#E2DDD2] mb-4">
        <h2 className="font-serif text-xl font-medium text-[#1C1A17]">{title}</h2>
        <span className="font-label text-[11px] text-[#8F8A80]">
          {completeGoals.length}/{goals.length} DONE
        </span>
      </div>

      {/* Current Group */}
      <div className="mb-5">
        <div className="font-label text-[11px] text-[#B5482E] mb-2.5">CURRENT</div>
        {currentGoals.length === 0 ? (
          <p className="font-serif italic text-sm text-[#8F8A80] py-2">
            All goals completed!
          </p>
        ) : (
          <div className="space-y-2.5">
            {currentGoals.map((goal) => (
              <div
                key={goal.id}
                className="bg-[#F4F1EA]/60 border border-[#E2DDD2] rounded-[10px] p-3.5 flex items-start justify-between gap-3 hover:border-[#8F8A80]/60 transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <span className="text-base leading-snug">{goal.emoji}</span>
                  <span className="font-serif text-[15px] text-[#1C1A17] leading-snug">
                    {goal.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleGoal(goal.id)}
                  className="shrink-0 flex items-center gap-1.5 font-label text-[10px] px-2.5 py-1 rounded-[6px] border border-[#E2DDD2] bg-[#FBFAF6] text-[#8F8A80] hover:border-[#4F7A4A] hover:text-[#4F7A4A] transition-colors cursor-pointer"
                >
                  <span className="w-3 h-3 rounded-[3px] border border-current inline-block" />
                  <span>MARK AS COMPLETE</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Complete Group */}
      <div className="mb-4">
        <div className="font-label text-[11px] text-[#4F7A4A] mb-2.5">COMPLETE</div>
        {completeGoals.length === 0 ? (
          <p className="font-serif italic text-sm text-[#8F8A80] py-1">
            No completed goals yet.
          </p>
        ) : (
          <div className="space-y-2">
            {completeGoals.map((goal) => (
              <div
                key={goal.id}
                className="bg-[#DDE7DA]/45 border border-[#4F7A4A]/25 rounded-[10px] p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-base shrink-0">{goal.emoji}</span>
                  <span className="font-serif text-[15px] text-[#8F8A80] line-through truncate">
                    {goal.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleGoal(goal.id)}
                  aria-label="Unmark goal"
                  className="w-6 h-6 shrink-0 rounded-[6px] bg-[#DDE7DA] border border-[#4F7A4A] text-[#4F7A4A] flex items-center justify-center cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Goal */}
      <div className="mt-auto pt-3 border-t border-[#E2DDD2]/70">
        {isAdding ? (
          <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              className="w-11 text-center bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-1.5 py-1.5 text-sm focus:outline-none focus:border-[#B5482E]"
              maxLength={4}
            />
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`New ${type} goal...`}
              autoFocus
              className="flex-1 min-w-[140px] bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-3 py-1.5 font-serif text-sm text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <button
              type="submit"
              className="font-label text-[10px] px-3 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] cursor-pointer"
            >
              ADD
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="font-label text-[10px] px-2 py-1.5 text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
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
            <span>+ ADD GOAL</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function GoalsSection({
  goals,
  onToggleGoal,
  onAddGoal,
}: GoalsSectionProps) {
  const weeklyGoals = goals.filter((g) => g.type === 'weekly');
  const monthlyGoals = goals.filter((g) => g.type === 'monthly');

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <GoalColumn
        title="Weekly Goals"
        type="weekly"
        goals={weeklyGoals}
        onToggleGoal={onToggleGoal}
        onAddGoal={onAddGoal}
      />
      <GoalColumn
        title="Monthly Goals"
        type="monthly"
        goals={monthlyGoals}
        onToggleGoal={onToggleGoal}
        onAddGoal={onAddGoal}
      />
    </section>
  );
}
