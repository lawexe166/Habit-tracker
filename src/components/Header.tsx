import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HeaderProps {
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  completionRate: number;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function Header({
  currentDate,
  onPrevMonth,
  onNextMonth,
  completionRate,
}: HeaderProps) {
  const monthLabel = `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1A17] select-none">
          habits<span className="text-[#B5482E]">.</span>
        </h1>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#FBFAF6] border border-[#E2DDD2] rounded-[10px] px-1.5 py-1 shadow-[0_1px_2px_rgba(28,26,23,0.04)]">
            <button
              onClick={onPrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-[6px] text-[#8F8A80] hover:text-[#1C1A17] hover:bg-[#F4F1EA] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-label text-xs font-medium text-[#1C1A17] px-3 min-w-[140px] text-center">
              {monthLabel}
            </span>
            <button
              onClick={onNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-[6px] text-[#8F8A80] hover:text-[#1C1A17] hover:bg-[#F4F1EA] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Thin progress bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-[#E2DDD2]/70 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#B5482E] rounded-full transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, completionRate))}%` }}
          />
        </div>
        <span className="font-label text-[11px] text-[#8F8A80] shrink-0">
          {completionRate}% DONE
        </span>
      </div>
    </header>
  );
}
