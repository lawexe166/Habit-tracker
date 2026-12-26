import { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { supabase } from '../lib/supabase';

export interface GradeItem {
  id: string;
  subject: string;
  term: string;
  weight: number;
  score: number; // 0 - 10 scale
}

const GPA_STORAGE_KEY = 'habit-tracker-gpa-v1';

const DEFAULT_GRADES: GradeItem[] = [
  { id: 'g1', subject: 'Mathematics', term: 'HK1', weight: 2, score: 9.0 },
  { id: 'g2', subject: 'Chemistry', term: 'HK1', weight: 2, score: 9.2 },
  { id: 'g3', subject: 'English', term: 'HK1', weight: 2, score: 8.8 },
  { id: 'g4', subject: 'Literature', term: 'HK1', weight: 2, score: 8.0 },
  { id: 'g5', subject: 'Physics', term: 'HK1', weight: 1, score: 8.5 },
];

function loadLocalGrades(): GradeItem[] {
  try {
    const raw = localStorage.getItem(GPA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as GradeItem[];
    }
  } catch {
    // ignore
  }
  return DEFAULT_GRADES;
}

function toFourScale(score10: number): number {
  if (score10 >= 8.5) return 4.0;
  if (score10 >= 8.0) return 3.5;
  if (score10 >= 7.0) return 3.0;
  if (score10 >= 6.5) return 2.5;
  if (score10 >= 5.5) return 2.0;
  if (score10 >= 5.0) return 1.5;
  if (score10 >= 4.0) return 1.0;
  return 0.0;
}

function toLetter(score10: number): string {
  if (score10 >= 9.0) return 'A+';
  if (score10 >= 8.5) return 'A';
  if (score10 >= 8.0) return 'B+';
  if (score10 >= 7.0) return 'B';
  if (score10 >= 6.5) return 'C+';
  if (score10 >= 5.5) return 'C';
  if (score10 >= 5.0) return 'D+';
  if (score10 >= 4.0) return 'D';
  return 'F';
}

export function GpaManager() {
  const [grades, setGrades] = useState<GradeItem[]>(loadLocalGrades);
  const [termFilter, setTermFilter] = useState<'ALL' | 'HK1' | 'HK2'>('ALL');
  const [isAdding, setIsAdding] = useState(false);

  const [subject, setSubject] = useState('');
  const [term, setTerm] = useState<'HK1' | 'HK2'>('HK1');
  const [weight, setWeight] = useState('1');
  const [score, setScore] = useState('');

  const hasLoadedRemote = useRef(false);

  useEffect(() => {
    if (!supabase) {
      hasLoadedRemote.current = true;
      return;
    }
    supabase
      .from('tracker_state')
      .select('data')
      .eq('id', 'gpa')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.data && Array.isArray(data.data)) {
          setGrades(data.data as GradeItem[]);
        }
        hasLoadedRemote.current = true;
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(GPA_STORAGE_KEY, JSON.stringify(grades));
    } catch {
      // ignore
    }
    if (supabase && hasLoadedRemote.current) {
      supabase
        .from('tracker_state')
        .upsert({ id: 'gpa', data: grades, updated_at: new Date().toISOString() })
        .then(() => {});
    }
  }, [grades]);

  const visibleGrades = useMemo(() => {
    if (termFilter === 'ALL') return grades;
    return grades.filter((g) => g.term === termFilter);
  }, [grades, termFilter]);

  const stats = useMemo(() => {
    const totalWeight = visibleGrades.reduce((sum, g) => sum + Math.max(0, g.weight), 0);
    if (totalWeight === 0) {
      return { gpa10: 0, gpa4: 0, totalWeight: 0, label: 'NO DATA', color: 'text-[#8F8A80]' };
    }
    const weighted10 =
      visibleGrades.reduce((sum, g) => sum + g.score * g.weight, 0) / totalWeight;
    const weighted4 =
      visibleGrades.reduce((sum, g) => sum + toFourScale(g.score) * g.weight, 0) / totalWeight;

    let label = 'NEEDS FOCUS';
    let color = 'text-[#B5482E]';
    if (weighted10 >= 9.0) {
      label = 'EXCELLENT';
      color = 'text-[#4F7A4A]';
    } else if (weighted10 >= 8.0) {
      label = 'VERY GOOD';
      color = 'text-[#4F7A4A]';
    } else if (weighted10 >= 6.5) {
      label = 'GOOD';
      color = 'text-[#A58C3C]';
    }

    return {
      gpa10: weighted10,
      gpa4: weighted4,
      totalWeight,
      label,
      color,
    };
  }, [visibleGrades]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = subject.trim();
    const numScore = parseFloat(score);
    const numWeight = parseFloat(weight);
    if (!trimmed || Number.isNaN(numScore) || numScore < 0 || numScore > 10) return;

    const item: GradeItem = {
      id: `g-${Date.now()}`,
      subject: trimmed,
      term,
      weight: Number.isNaN(numWeight) || numWeight <= 0 ? 1 : numWeight,
      score: Math.round(numScore * 100) / 100,
    };
    setGrades((prev) => [...prev, item]);
    setSubject('');
    setScore('');
    setWeight('1');
    setIsAdding(false);
  };

  const handleUpdateScore = (id: string, value: string) => {
    const num = parseFloat(value);
    if (Number.isNaN(num)) return;
    const clamped = Math.min(10, Math.max(0, Math.round(num * 100) / 100));
    setGrades((prev) =>
      prev.map((g) => (g.id === id ? { ...g, score: clamped } : g))
    );
  };

  const handleDelete = (id: string) => {
    setGrades((prev) => prev.filter((g) => g.id !== id));
  };

  const chartData = visibleGrades.map((g) => ({
    name: g.subject.length > 10 ? `${g.subject.slice(0, 10)}…` : g.subject,
    fullName: g.subject,
    score: g.score,
  }));

  return (
    <div className="space-y-6">
      {/* Header + Summary */}
      <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2] mb-5">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#1C1A17]">
              GPA Manager
            </h2>
            <p className="font-label text-[11px] text-[#8F8A80] mt-0.5">
              {visibleGrades.length} SUBJECTS · SYNCED ON SUPABASE
            </p>
          </div>

          <div className="inline-flex bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] p-0.5">
            {(['ALL', 'HK1', 'HK2'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTermFilter(t)}
                className={`font-label text-[11px] px-3 py-1 rounded-[6px] transition-colors cursor-pointer ${
                  termFilter === t
                    ? 'bg-[#FBFAF6] text-[#B5482E] shadow-[0_1px_2px_rgba(28,26,23,0.05)] font-medium'
                    : 'text-[#8F8A80] hover:text-[#1C1A17]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3.5">
            <div className="font-label text-[10px] text-[#8F8A80]">GPA (10.0 SCALE)</div>
            <div className="font-serif text-3xl font-medium text-[#1C1A17] mt-1">
              {stats.gpa10.toFixed(2)}
            </div>
          </div>

          <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3.5">
            <div className="font-label text-[10px] text-[#8F8A80]">GPA (4.0 SCALE)</div>
            <div className="font-serif text-3xl font-medium text-[#1C1A17] mt-1">
              {stats.gpa4.toFixed(2)}
            </div>
          </div>

          <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3.5 flex flex-col justify-between">
            <div className="font-label text-[10px] text-[#8F8A80]">STANDING</div>
            <div className="flex items-baseline justify-between mt-1">
              <span className={`font-label text-sm font-semibold ${stats.color}`}>
                {stats.label}
              </span>
              <span className="font-label text-[10px] text-[#8F8A80]">
                {stats.totalWeight} CREDITS
              </span>
            </div>
          </div>
        </div>

        {/* Score Chart */}
        {chartData.length > 0 && (
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD2" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#8F8A80', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E2DDD2' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 10]}
                  tick={{ fill: '#8F8A80', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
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
                  formatter={(value: number) => [`${value.toFixed(2)} / 10`, 'Score']}
                />
                <Bar dataKey="score" fill="#B5482E" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Subjects Table */}
      <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2DDD2] flex items-center justify-between">
          <h3 className="font-serif text-lg font-medium text-[#1C1A17]">Subjects</h3>
          {!isAdding && (
            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-1.5 font-label text-[11px] px-3 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD SUBJECT</span>
            </button>
          )}
        </div>

        {isAdding && (
          <form
            onSubmit={handleAdd}
            className="px-5 py-3.5 border-b border-[#E2DDD2] bg-[#F4F1EA]/60 flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject name (e.g. Biology)..."
              autoFocus
              className="flex-1 min-w-[170px] bg-[#FBFAF6] border border-[#E2DDD2] rounded-[8px] px-3 py-1.5 font-serif text-sm text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value as 'HK1' | 'HK2')}
              className="bg-[#FBFAF6] border border-[#E2DDD2] rounded-[8px] px-2.5 py-1.5 font-label text-[11px] text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            >
              <option value="HK1">HK1</option>
              <option value="HK2">HK2</option>
            </select>
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="Weight"
              title="Hệ số / Tín chỉ"
              className="w-20 bg-[#FBFAF6] border border-[#E2DDD2] rounded-[8px] px-2.5 py-1.5 font-label text-xs text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <input
              type="number"
              min="0"
              max="10"
              step="0.1"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder="Score"
              className="w-24 bg-[#FBFAF6] border border-[#E2DDD2] rounded-[8px] px-2.5 py-1.5 font-label text-xs text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <button
              type="submit"
              className="font-label text-[11px] px-3.5 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] cursor-pointer"
            >
              SAVE
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="font-label text-[11px] px-2.5 py-1.5 text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
            >
              CANCEL
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#F4F1EA]/50">
                <th className="px-5 py-2.5 font-label text-[11px] text-[#8F8A80]">SUBJECT</th>
                <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">TERM</th>
                <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">WEIGHT</th>
                <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">SCORE (10)</th>
                <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">4.0</th>
                <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">GRADE</th>
                <th className="px-4 py-2.5 font-label text-[11px] text-[#8F8A80] text-right"></th>
              </tr>
            </thead>
            <tbody>
              {visibleGrades.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center font-serif italic text-sm text-[#8F8A80]"
                  >
                    No subjects yet. Click "ADD SUBJECT" to add your first grade.
                  </td>
                </tr>
              ) : (
                visibleGrades.map((g) => (
                  <tr
                    key={g.id}
                    className="border-b border-[#E2DDD2]/70 last:border-b-0 hover:bg-[#F4F1EA]/40 transition-colors"
                  >
                    <td className="px-5 py-3 font-serif text-[15px] text-[#1C1A17]">
                      {g.subject}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="font-label text-[10px] px-2 py-0.5 rounded-[6px] bg-[#F4F1EA] border border-[#E2DDD2] text-[#8F8A80]">
                        {g.term}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-label text-xs text-[#8F8A80]">
                      ×{g.weight}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        defaultValue={g.score}
                        onBlur={(e) => handleUpdateScore(g.id, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleUpdateScore(g.id, e.currentTarget.value);
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-16 text-center bg-[#F4F1EA] border border-[#E2DDD2] rounded-[6px] px-1.5 py-1 font-label text-xs text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
                      />
                    </td>
                    <td className="px-3 py-3 text-center font-label text-xs text-[#1C1A17]">
                      {toFourScale(g.score).toFixed(1)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`font-label text-[10px] font-semibold px-2 py-0.5 rounded-[6px] ${
                          g.score >= 8.0
                            ? 'bg-[#DDE7DA] text-[#4F7A4A]'
                            : g.score >= 6.5
                            ? 'bg-[#F4F1EA] text-[#A58C3C] border border-[#E2DDD2]'
                            : 'bg-[#E9D9D2] text-[#B5482E]'
                        }`}
                      >
                        {toLetter(g.score)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(g.id)}
                        aria-label={`Delete ${g.subject}`}
                        className="p-1 text-[#8F8A80] hover:text-[#B5482E] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
