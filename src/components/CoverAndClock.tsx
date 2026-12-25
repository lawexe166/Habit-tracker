import { useState, useEffect } from 'react';

export function CoverAndClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex justify-end mb-4">
      <div className="bg-[#FBFAF6]/90 backdrop-blur-sm border border-[#E2DDD2] rounded-[10px] px-4 py-2.5 shadow-[0_2px_8px_rgba(28,26,23,0.06)] flex items-center gap-4">
        <div className="font-label text-lg sm:text-xl font-semibold text-[#1C1A17] tracking-wider leading-none">
          {timeStr}
        </div>
        <div className="h-4 w-px bg-[#E2DDD2]" />
        <div className="font-serif italic text-xs sm:text-sm text-[#8F8A80]">
          {dateStr}
        </div>
      </div>
    </div>
  );
}
