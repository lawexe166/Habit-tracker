import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Habit, CompletionMap } from '../types';

interface MonthlyProgressProps {
  habits: Habit[];
  completions: CompletionMap;
  year: number;
  month: number;
  daysInMonth: number;
  completionRate: number;
}

type TabType = 'chart' | 'calendar' | 'table';

const TARGET_PERCENT = 80;

export function MonthlyProgress({
  habits,
  completions,
  year,
  month,
  daysInMonth,
  completionRate,
}: MonthlyProgressProps) {
  const [activeTab, setActiveTab] = useState<TabType>('chart');

  const dailyData = useMemo(() => {
    const result = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      let doneCount = 0;
      habits.forEach((h) => {
        if (completions[`${h.id}:${dateStr}`]) doneCount++;
      });
      const pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;
      result.push({
        day: String(d).padStart(2, '0'),
        dayNum: d,
        percent: pct,
        doneCount,
      });
    }
    return result;
  }, [habits, completions, year, month, daysInMonth]);

  const habitStats = useMemo(() => {
    return habits.map((h) => {
      let count = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (completions[`${h.id}:${dateStr}`]) count++;
      }
      const pct = daysInMonth > 0 ? Math.round((count / daysInMonth) * 100) : 0;
      return { ...h, count, pct };
    });
  }, [habits, completions, year, month, daysInMonth]);

  const periodStats = useMemo(() => {
    const today = new Date();
    const formatKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    // 1. Today
    const todayStr = formatKey(today);
    let todayDone = 0;
    habits.forEach((h) => {
      if (completions[`${h.id}:${todayStr}`]) todayDone++;
    });
    const todayPct = habits.length > 0 ? Math.round((todayDone / habits.length) * 100) : 0;

    // 2. Last 7 days (1 week)
    let weekDone = 0;
    const weekTotal = habits.length * 7;
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dStr = formatKey(d);
      habits.forEach((h) => {
        if (completions[`${h.id}:${dStr}`]) weekDone++;
      });
    }
    const weekPct = weekTotal > 0 ? Math.round((weekDone / weekTotal) * 100) : 0;

    const getEval = (pct: number) => {
      if (pct >= 80) return { label: 'EXCELLENT', color: 'text-[#4F7A4A]' };
      if (pct >= 50) return { label: 'GOOD', color: 'text-[#A58C3C]' };
      return { label: 'NEEDS FOCUS', color: 'text-[#B5482E]' };
    };

    return {
      today: { done: todayDone, total: habits.length, pct: todayPct, eval: getEval(todayPct) },
      week: { done: weekDone, total: weekTotal, pct: weekPct, eval: getEval(weekPct) },
      month: { pct: completionRate, eval: getEval(completionRate) },
    };
  }, [habits, completions, completionRate]);

  // SVG Ring calculations
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completionRate / 100) * circumference;
  const ringColor =
    completionRate >= TARGET_PERCENT
      ? '#4F7A4A'
      : completionRate >= 40
      ? '#A58C3C'
      : '#B5482E';

  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun

  return (
    <section className="bg-[#FBFAF6] border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5 mb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-serif text-xl font-medium text-[#1C1A17]">
            Monthly Progress
          </h2>
          <p className="font-label text-[11px] text-[#8F8A80] mt-0.5">
            TARGET: {TARGET_PERCENT}% CONSISTENCY
          </p>
        </div>

        {/* Tabs */}
        <div className="inline-flex bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] p-0.5">
          {(['chart', 'calendar', 'table'] as TabType[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`font-label text-[11px] px-3 py-1.5 rounded-[6px] transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#FBFAF6] text-[#B5482E] shadow-[0_1px_2px_rgba(28,26,23,0.05)] font-medium'
                  : 'text-[#8F8A80] hover:text-[#1C1A17]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* 1 Day / 1 Week / 1 Month Evaluation */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3 flex items-center justify-between">
          <div>
            <div className="font-label text-[10px] text-[#8F8A80]">TODAY (1 DAY)</div>
            <div className="font-serif text-lg font-medium text-[#1C1A17] mt-0.5">
              {periodStats.today.pct}%{' '}
              <span className="text-xs text-[#8F8A80] font-normal">
                ({periodStats.today.done}/{periodStats.today.total})
              </span>
            </div>
          </div>
          <span className={`font-label text-[10px] font-semibold ${periodStats.today.eval.color}`}>
            {periodStats.today.eval.label}
          </span>
        </div>

        <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3 flex items-center justify-between">
          <div>
            <div className="font-label text-[10px] text-[#8F8A80]">LAST 7 DAYS (1 WEEK)</div>
            <div className="font-serif text-lg font-medium text-[#1C1A17] mt-0.5">
              {periodStats.week.pct}%{' '}
              <span className="text-xs text-[#8F8A80] font-normal">
                ({periodStats.week.done}/{periodStats.week.total})
              </span>
            </div>
          </div>
          <span className={`font-label text-[10px] font-semibold ${periodStats.week.eval.color}`}>
            {periodStats.week.eval.label}
          </span>
        </div>

        <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3 flex items-center justify-between">
          <div>
            <div className="font-label text-[10px] text-[#8F8A80]">THIS MONTH (1 MONTH)</div>
            <div className="font-serif text-lg font-medium text-[#1C1A17] mt-0.5">
              {periodStats.month.pct}%
            </div>
          </div>
          <span className={`font-label text-[10px] font-semibold ${periodStats.month.eval.color}`}>
            {periodStats.month.eval.label}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Progress Ring */}
        <div className="lg:col-span-3 flex flex-col items-center justify-center py-4 border-b lg:border-b-0 lg:border-r border-[#E2DDD2]">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#E2DDD2"
                strokeWidth="7"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-label text-xl font-semibold text-[#1C1A17]">
                {completionRate}%
              </span>
              <span className="font-label text-[9px] text-[#8F8A80]">
                GOAL {TARGET_PERCENT}%
              </span>
            </div>
          </div>
          <span className="font-serif text-sm text-[#8F8A80] mt-3 text-center">
            {completionRate >= TARGET_PERCENT
              ? 'Target achieved! Keep going.'
              : `${TARGET_PERCENT - completionRate}% away from monthly goal`}
          </span>
        </div>

        {/* Right: Tab Content */}
        <div className="lg:col-span-9 min-h-[220px]">
          {activeTab === 'chart' && (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="accentFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B5482E" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#B5482E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD2" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: '#8F8A80', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: '#E2DDD2' }}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#8F8A80', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FBFAF6',
                      borderColor: '#E2DDD2',
                      borderRadius: '8px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '11px',
                      color: '#1C1A17',
                    }}
                    formatter={(value: number) => [`${value}%`, 'Completed']}
                    labelFormatter={(label) => `Day ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="percent"
                    stroke="#B5482E"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#accentFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === 'calendar' && (
            <div>
              <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-center">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                  <div key={d} className="font-label text-[10px] text-[#8F8A80] py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-10 rounded-[8px]" />
                ))}
                {dailyData.map((d) => {
                  const bg =
                    d.percent >= 80
                      ? 'bg-[#DDE7DA] border-[#4F7A4A]/40 text-[#4F7A4A]'
                      : d.percent > 0
                      ? 'bg-[#E9D9D2]/60 border-[#B5482E]/30 text-[#1C1A17]'
                      : 'bg-[#F4F1EA]/60 border-[#E2DDD2] text-[#8F8A80]';
                  return (
                    <div
                      key={d.dayNum}
                      className={`h-10 rounded-[8px] border flex flex-col items-center justify-center ${bg}`}
                    >
                      <span className="font-label text-[10px] leading-none">{d.day}</span>
                      <span className="font-label text-[9px] opacity-80 mt-0.5">
                        {d.percent}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2DDD2]">
                    <th className="font-label text-[11px] text-[#8F8A80] py-2">HABIT</th>
                    <th className="font-label text-[11px] text-[#8F8A80] py-2 text-right">
                      DONE
                    </th>
                    <th className="font-label text-[11px] text-[#8F8A80] py-2 text-right">
                      RATE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {habitStats.map((h) => (
                    <tr key={h.id} className="border-b border-[#E2DDD2]/60 last:border-b-0">
                      <td className="py-2.5 font-serif text-sm text-[#1C1A17]">
                        <span className="mr-2">{h.emoji}</span>
                        {h.name}
                      </td>
                      <td className="py-2.5 font-label text-xs text-[#8F8A80] text-right">
                        {h.count}/{daysInMonth}
                      </td>
                      <td className="py-2.5 font-label text-xs text-right font-medium text-[#1C1A17]">
                        {h.pct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
