import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Delete,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { supabase } from '../lib/supabase';

export type ScoreType = 'dgtx' | 'gk' | 'ck';

export interface ScoreEntry {
  id: string;
  value: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface SubjectRecord {
  id: string;
  name: string;
  term: 'HK1' | 'HK2';
  accent: string; // palette color key
  target?: number;
  dgtx: ScoreEntry[];
  gk: ScoreEntry[];
  ck: ScoreEntry[];
}

const GPA_STORAGE_KEY = 'habit-tracker-gpa-v2';

const TODAY_STR = () => new Date().toISOString().slice(0, 10);

const ACCENT_COLORS = ['#B5482E', '#4F7A4A', '#A58C3C', '#6B5B4B', '#8F6A52'];

const INITIAL_SUBJECTS: SubjectRecord[] = [
  {
    id: 'sub-toan',
    name: 'Mathematics',
    term: 'HK1',
    accent: '#B5482E',
    dgtx: [{ id: 't1', value: 9, date: '2026-11-09' }],
    gk: [{ id: 't2', value: 8, date: '2026-11-09' }],
    ck: [],
  },
  {
    id: 'sub-ly',
    name: 'Physics',
    term: 'HK1',
    accent: '#4F7A4A',
    dgtx: [
      { id: 'l1', value: 9, date: '2026-10-15' },
      { id: 'l2', value: 8, date: '2026-11-02' },
      { id: 'l3', value: 8, date: '2026-11-20' },
    ],
    gk: [{ id: 'l4', value: 9.5, date: '2026-11-09' }],
    ck: [{ id: 'l5', value: 9.5, date: '2026-12-20' }],
  },
  {
    id: 'sub-hoa',
    name: 'Chemistry',
    term: 'HK1',
    accent: '#A58C3C',
    dgtx: [
      { id: 'h1', value: 9, date: '2026-10-18' },
      { id: 'h2', value: 10, date: '2026-11-12' },
    ],
    gk: [{ id: 'h3', value: 9, date: '2026-11-09' }],
    ck: [],
  },
  {
    id: 'sub-sinh',
    name: 'Biology',
    term: 'HK1',
    accent: '#4F7A4A',
    dgtx: [
      { id: 's1', value: 10, date: '2026-10-12' },
      { id: 's2', value: 10, date: '2026-11-01' },
      { id: 's3', value: 9, date: '2026-11-18' },
    ],
    gk: [{ id: 's4', value: 10, date: '2026-11-09' }],
    ck: [{ id: 's5', value: 7.7, date: '2026-12-20' }],
  },
  {
    id: 'sub-van',
    name: 'Literature',
    term: 'HK1',
    accent: '#8F6A52',
    dgtx: [
      { id: 'v1', value: 8, date: '2026-10-20' },
      { id: 'v2', value: 7, date: '2026-11-15' },
    ],
    gk: [{ id: 'v3', value: 8.5, date: '2026-11-09' }],
    ck: [],
  },
  {
    id: 'sub-su',
    name: 'History',
    term: 'HK1',
    accent: '#6B5B4B',
    dgtx: [{ id: 'su1', value: 10, date: '2026-11-05' }],
    gk: [{ id: 'su2', value: 9.5, date: '2026-11-09' }],
    ck: [],
  },
  {
    id: 'sub-dia',
    name: 'Geography',
    term: 'HK1',
    accent: '#A58C3C',
    dgtx: [{ id: 'd1', value: 8.8, date: '2026-11-06' }],
    gk: [{ id: 'd2', value: 7.5, date: '2026-11-09' }],
    ck: [],
  },
  {
    id: 'sub-nn',
    name: 'English',
    term: 'HK1',
    accent: '#B5482E',
    dgtx: [
      { id: 'nn1', value: 9, date: '2026-10-14' },
      { id: 'nn2', value: 9.3, date: '2026-11-03' },
      { id: 'nn3', value: 9, date: '2026-11-22' },
    ],
    gk: [{ id: 'nn4', value: 9.3, date: '2026-11-09' }],
    ck: [],
  },
  {
    id: 'sub-gdqp',
    name: 'Defense Ed.',
    term: 'HK1',
    accent: '#4F7A4A',
    dgtx: [
      { id: 'q1', value: 10, date: '2026-10-25' },
      { id: 'q2', value: 9, date: '2026-11-16' },
    ],
    gk: [{ id: 'q3', value: 10, date: '2026-11-09' }],
    ck: [{ id: 'q4', value: 10, date: '2026-12-20' }],
  },
  {
    id: 'sub-nn2',
    name: '2nd Language',
    term: 'HK1',
    accent: '#8F6A52',
    dgtx: [
      { id: 'n21', value: 10, date: '2026-10-10' },
      { id: 'n22', value: 10, date: '2026-11-01' },
      { id: 'n23', value: 10, date: '2026-11-19' },
    ],
    gk: [{ id: 'n24', value: 7, date: '2026-11-09' }],
    ck: [{ id: 'n25', value: 9.3, date: '2026-12-20' }],
  },
];

function loadLocalSubjects(): SubjectRecord[] {
  try {
    const raw = localStorage.getItem(GPA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as SubjectRecord[];
    }
  } catch {
    // ignore
  }
  return INITIAL_SUBJECTS;
}

/**
 * Vietnamese TT22/2021 formula:
 * TBM = (sum(ĐGTX) * 1 + avg(GK) * 2 + avg(CK) * 3) / (count(ĐGTX) + 2 + 3)
 */
function calcSubjectAverage(sub: SubjectRecord): {
  official: number | null;
  provisional: number | null;
  hasAll: boolean;
  gkVal: number | null;
  ckVal: number | null;
} {
  const dgtxSum = sub.dgtx.reduce((acc, s) => acc + s.value, 0);
  const dgtxCount = sub.dgtx.length;

  const gkVal =
    sub.gk.length > 0
      ? sub.gk.reduce((acc, s) => acc + s.value, 0) / sub.gk.length
      : null;
  const ckVal =
    sub.ck.length > 0
      ? sub.ck.reduce((acc, s) => acc + s.value, 0) / sub.ck.length
      : null;

  const hasAll = dgtxCount > 0 && gkVal !== null && ckVal !== null;

  let totalScore = dgtxSum;
  let totalWeight = dgtxCount;
  if (gkVal !== null) {
    totalScore += gkVal * 2;
    totalWeight += 2;
  }
  if (ckVal !== null) {
    totalScore += ckVal * 3;
    totalWeight += 3;
  }

  const provisional =
    totalWeight > 0 ? Math.round((totalScore / totalWeight) * 10) / 10 : null;
  const official = hasAll ? provisional : null;

  return { official, provisional, hasAll, gkVal, ckVal };
}

function calcNeededCK(sub: SubjectRecord, goalTbm: number): number | null {
  if (sub.ck.length > 0) return null;
  const dgtxSum = sub.dgtx.reduce((acc, s) => acc + s.value, 0);
  const dgtxCount = sub.dgtx.length;
  const gkVal =
    sub.gk.length > 0
      ? sub.gk.reduce((acc, s) => acc + s.value, 0) / sub.gk.length
      : null;
  if (dgtxCount === 0 || gkVal === null) return null;

  const totalWeight = dgtxCount + 2 + 3;
  const needed = (goalTbm * totalWeight - dgtxSum - gkVal * 2) / 3;
  return Math.round(needed * 10) / 10;
}

function formatNum(v: number | null): string {
  if (v === null) return '—';
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

export function GpaManager() {
  const [subjects, setSubjects] = useState<SubjectRecord[]>(loadLocalSubjects);
  const [termFilter, setTermFilter] = useState<'HK1' | 'HK2'>('HK1');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Add new subject inline form
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  // Score modal (with keypad)
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<ScoreType>('dgtx');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');
  const [inputNote, setInputNote] = useState('');

  // Collapsible sections in detail view
  const [expanded, setExpanded] = useState<Record<ScoreType, boolean>>({
    dgtx: true,
    gk: true,
    ck: true,
  });

  const hasLoadedRemote = useRef(false);

  // Load from Supabase
  useEffect(() => {
    if (!supabase) {
      hasLoadedRemote.current = true;
      return;
    }
    supabase
      .from('tracker_state')
      .select('data')
      .eq('id', 'gpa_v2')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.data && Array.isArray(data.data) && data.data.length > 0) {
          setSubjects(data.data as SubjectRecord[]);
        }
        hasLoadedRemote.current = true;
      });
  }, []);

  // Save to localStorage + Supabase
  useEffect(() => {
    try {
      localStorage.setItem(GPA_STORAGE_KEY, JSON.stringify(subjects));
    } catch {
      // ignore
    }
    if (supabase && hasLoadedRemote.current) {
      supabase
        .from('tracker_state')
        .upsert({ id: 'gpa_v2', data: subjects, updated_at: new Date().toISOString() })
        .then(() => {});
    }
  }, [subjects]);

  const termSubjects = useMemo(
    () => subjects.filter((s) => s.term === termFilter),
    [subjects, termFilter]
  );

  const selectedSubject = useMemo(
    () => subjects.find((s) => s.id === selectedId) ?? null,
    [subjects, selectedId]
  );

  const summary = useMemo(() => {
    const computed = termSubjects.map((sub) => ({
      sub,
      calc: calcSubjectAverage(sub),
    }));

    const officialScores = computed
      .map((c) => c.calc.official)
      .filter((v): v is number => v !== null);
    const provisionalScores = computed
      .map((c) => c.calc.provisional)
      .filter((v): v is number => v !== null);

    const avgOfficial =
      officialScores.length > 0
        ? officialScores.reduce((a, b) => a + b, 0) / officialScores.length
        : null;
    const avgProvisional =
      provisionalScores.length > 0
        ? provisionalScores.reduce((a, b) => a + b, 0) / provisionalScores.length
        : null;

    const strong = computed
      .filter((c) => (c.calc.official ?? c.calc.provisional ?? 0) >= 9.0)
      .sort(
        (a, b) =>
          (b.calc.official ?? b.calc.provisional ?? 0) -
          (a.calc.official ?? a.calc.provisional ?? 0)
      );

    const needImprove = computed
      .filter((c) => {
        const score = c.calc.official ?? c.calc.provisional;
        const ckDip =
          c.calc.ckVal !== null && c.calc.gkVal !== null && c.calc.ckVal < c.calc.gkVal - 1.5;
        return (score !== null && score < 8.5) || ckDip;
      })
      .sort(
        (a, b) =>
          (a.calc.official ?? a.calc.provisional ?? 10) -
          (b.calc.official ?? b.calc.provisional ?? 10)
      );

    const pendingCk = computed
      .filter((c) => !c.calc.hasAll)
      .map((c) => ({
        name: c.sub.name,
        need8: calcNeededCK(c.sub, 8.0),
        need9: calcNeededCK(c.sub, 9.0),
      }))
      .filter((p) => p.need8 !== null);

    return {
      computed,
      officialCount: officialScores.length,
      avgOfficial,
      avgProvisional,
      strong,
      needImprove,
      pendingCk,
    };
  }, [termSubjects]);

  const openAddScoreModal = (type: ScoreType) => {
    setModalType(type);
    setEditingEntryId(null);
    setInputVal('');
    setInputNote('');
    setModalOpen(true);
  };

  const openEditScoreModal = (type: ScoreType, entry: ScoreEntry) => {
    setModalType(type);
    setEditingEntryId(entry.id);
    setInputVal(String(entry.value));
    setInputNote(entry.note ?? '');
    setModalOpen(true);
  };

  const handleKeypadPress = (key: string) => {
    if (key === 'BACK') {
      setInputVal((prev) => prev.slice(0, -1));
      return;
    }
    if (key === 'CLEAR') {
      setInputVal('');
      return;
    }
    if (key === '.') {
      if (inputVal.includes('.')) return;
      setInputVal((prev) => (prev === '' ? '0.' : `${prev}.`));
      return;
    }
    const next = `${inputVal}${key}`;
    const num = parseFloat(next);
    if (!Number.isNaN(num) && num <= 10 && next.length <= 5) {
      setInputVal(next);
    }
  };

  const handleSaveScore = () => {
    if (!selectedSubject) return;
    const num = parseFloat(inputVal);
    if (Number.isNaN(num) || num < 0 || num > 10) return;
    const cleanVal = Math.round(num * 100) / 100;

    setSubjects((prev) =>
      prev.map((sub) => {
        if (sub.id !== selectedSubject.id) return sub;
        const list = [...sub[modalType]];
        if (editingEntryId) {
          const idx = list.findIndex((item) => item.id === editingEntryId);
          if (idx >= 0) {
            list[idx] = {
              ...list[idx],
              value: cleanVal,
              date: TODAY_STR(),
              note: inputNote.trim() || undefined,
            };
          }
        } else {
          list.push({
            id: `${modalType}-${Date.now()}`,
            value: cleanVal,
            date: TODAY_STR(),
            note: inputNote.trim() || undefined,
          });
        }
        return { ...sub, [modalType]: list };
      })
    );

    setModalOpen(false);
    setEditingEntryId(null);
    setInputVal('');
    setInputNote('');
  };

  const handleDeleteScore = (type: ScoreType, entryId: string) => {
    if (!selectedSubject) return;
    setSubjects((prev) =>
      prev.map((sub) =>
        sub.id === selectedSubject.id
          ? { ...sub, [type]: sub[type].filter((item) => item.id !== entryId) }
          : sub
      )
    );
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSubjectName.trim();
    if (!name) return;
    const item: SubjectRecord = {
      id: `sub-${Date.now()}`,
      name,
      term: termFilter,
      accent: ACCENT_COLORS[subjects.length % ACCENT_COLORS.length],
      dgtx: [],
      gk: [],
      ck: [],
    };
    setSubjects((prev) => [...prev, item]);
    setNewSubjectName('');
    setIsAddingSubject(false);
  };

  const handleDeleteSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleUpdateTarget = (value: string) => {
    if (!selectedSubject) return;
    const num = parseFloat(value);
    setSubjects((prev) =>
      prev.map((sub) =>
        sub.id === selectedSubject.id
          ? {
              ...sub,
              target:
                value === '' || Number.isNaN(num)
                  ? undefined
                  : Math.min(10, Math.max(0, num)),
            }
          : sub
      )
    );
  };

  const displayOverall = summary.avgOfficial ?? summary.avgProvisional;
  const chartData = summary.computed.map((c) => ({
    name: c.sub.name.length > 9 ? `${c.sub.name.slice(0, 9)}…` : c.sub.name,
    score: c.calc.official ?? c.calc.provisional ?? 0,
    isOfficial: c.calc.hasAll,
  }));

  // ──────────── DETAIL VIEW (Selected Subject) ────────────
  if (selectedSubject) {
    const calc = calcSubjectAverage(selectedSubject);
    const displayTbm = calc.official ?? calc.provisional;
    const need8 = calcNeededCK(selectedSubject, 8.0);
    const need9 = calcNeededCK(selectedSubject, 9.0);

    const groups: { key: ScoreType; label: string; badge: string }[] = [
      { key: 'dgtx', label: 'Regular Assessment', badge: 'WEIGHT ×1' },
      { key: 'gk', label: 'Midterm Exam', badge: 'WEIGHT ×2' },
      { key: 'ck', label: 'Final Exam', badge: 'WEIGHT ×3' },
    ];

    return (
      <div className="space-y-5">
        {/* Subject Header Card */}
        <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2] mb-4">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="inline-flex items-center gap-1.5 font-label text-[11px] text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAddScoreModal('dgtx')}
                className="inline-flex items-center gap-1.5 font-label text-[11px] px-3.5 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ADD SCORE</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSubject(selectedSubject.id)}
                title="Delete subject"
                className="p-1.5 rounded-[8px] border border-[#E2DDD2] text-[#8F8A80] hover:text-[#B5482E] hover:border-[#B5482E]/50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-label text-[10px] text-[#8F8A80]">
                {selectedSubject.term} · {calc.hasAll ? 'FINAL AVERAGE READY' : 'PROVISIONAL (MISSING FINAL)'}
              </div>
              <h2 className="font-serif text-3xl font-medium text-[#1C1A17] mt-1">
                {selectedSubject.name}
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <span className="font-serif text-sm text-[#8F8A80]">Target:</span>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={selectedSubject.target ?? ''}
                  onChange={(e) => handleUpdateTarget(e.target.value)}
                  placeholder="Not set"
                  className="w-24 bg-[#F4F1EA] border border-[#E2DDD2] rounded-[6px] px-2 py-0.5 font-label text-xs text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
                />
              </div>
            </div>

            <div className="flex flex-col items-center justify-center w-28 h-28 rounded-full border-2 border-[#B5482E]/40 bg-[#E9D9D2]/35">
              <span className="font-serif text-3xl font-semibold text-[#1C1A17] leading-none">
                {displayTbm !== null ? displayTbm.toFixed(2) : '—'}
              </span>
              <span className="font-label text-[9px] text-[#B5482E] mt-1.5">
                {calc.hasAll ? 'FINAL AVG' : 'PROVISIONAL'}
              </span>
            </div>
          </div>

          {!calc.hasAll && need8 !== null && need9 !== null && (
            <div className="mt-4 px-4 py-2.5 rounded-[10px] border border-[#A58C3C]/35 bg-[#F4F1EA]/80 font-serif text-sm text-[#1C1A17]">
              Need at least{' '}
              <span className="font-label text-xs font-semibold text-[#4F7A4A]">
                {Math.max(0, need8).toFixed(1)}
              </span>{' '}
              on Final Exam for 8.0 avg ·{' '}
              <span className="font-label text-xs font-semibold text-[#B5482E]">
                {Math.max(0, need9).toFixed(1)}
              </span>{' '}
              for 9.0 avg.
            </div>
          )}
        </section>

        {/* 3 Score Groups */}
        {groups.map((grp) => {
          const entries = selectedSubject[grp.key];
          const isOpen = expanded[grp.key];
          return (
            <section
              key={grp.key}
              className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [grp.key]: !prev[grp.key] }))
                }
                className="w-full px-5 py-3.5 border-b border-[#E2DDD2]/80 flex items-center justify-between cursor-pointer hover:bg-[#F4F1EA]/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-serif text-lg font-medium text-[#1C1A17]">
                    {grp.label}
                  </span>
                  <span className="font-label text-[10px] px-2 py-0.5 rounded-[6px] bg-[#E9D9D2]/60 text-[#B5482E]">
                    {grp.badge}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[#8F8A80]">
                  <span className="font-label text-[10px]">{entries.length} SCORES</span>
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {isOpen && (
                <div className="p-4 space-y-2.5">
                  {entries.length === 0 ? (
                    <div className="py-5 text-center">
                      <p className="font-serif italic text-sm text-[#8F8A80] mb-2">
                        No scores yet
                      </p>
                      <button
                        type="button"
                        onClick={() => openAddScoreModal(grp.key)}
                        className="font-label text-[10px] px-3 py-1 rounded-[6px] border border-[#E2DDD2] text-[#8F8A80] hover:text-[#B5482E] hover:border-[#B5482E]/50 cursor-pointer"
                      >
                        + ADD SCORE
                      </button>
                    </div>
                  ) : (
                    entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-[10px] border border-[#E2DDD2] bg-[#F4F1EA]/60"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-full border-2 border-[#4F7A4A]/40 bg-[#DDE7DA]/50 flex flex-col items-center justify-center shrink-0">
                            <span className="font-label text-sm font-semibold text-[#1C1A17]">
                              {entry.value.toFixed(2)}
                            </span>
                            <span className="font-label text-[8px] text-[#4F7A4A]">PTS</span>
                          </div>
                          <div className="min-w-0">
                            <div className="font-label text-[10px] text-[#8F8A80]">
                              UPDATED: {entry.date}
                            </div>
                            <div className="font-serif text-sm text-[#1C1A17] mt-0.5 truncate">
                              Note: {entry.note || '—'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditScoreModal(grp.key, entry)}
                            aria-label="Edit score"
                            className="p-2 rounded-[8px] border border-[#E2DDD2] bg-[#FBFAF6] text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScore(grp.key, entry.id)}
                            aria-label="Delete score"
                            className="p-2 rounded-[8px] border border-[#E2DDD2] bg-[#FBFAF6] text-[#8F8A80] hover:text-[#B5482E] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          );
        })}

        {/* Score Keypad Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1A17]/40 backdrop-blur-[2px] p-4">
            <div className="w-full max-w-sm bg-[#FBFAF6] border border-[#E2DDD2] rounded-[16px] shadow-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="font-label text-xs font-semibold text-[#1C1A17]">
                  SCORE WEIGHT
                </span>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Type Switcher */}
              <div className="grid grid-cols-3 bg-[#F4F1EA] border border-[#E2DDD2] rounded-[10px] p-0.5 mb-3">
                {([
                  { k: 'dgtx', l: 'Regular (×1)' },
                  { k: 'gk', l: 'Midterm (×2)' },
                  { k: 'ck', l: 'Final (×3)' },
                ] as const).map((tab) => (
                  <button
                    key={tab.k}
                    type="button"
                    onClick={() => setModalType(tab.k)}
                    className={`font-label text-[10px] py-2 rounded-[8px] transition-colors cursor-pointer ${
                      modalType === tab.k
                        ? 'bg-[#B5482E] text-[#FBFAF6] font-medium'
                        : 'text-[#8F8A80] hover:text-[#1C1A17]'
                    }`}
                  >
                    {tab.l}
                  </button>
                ))}
              </div>

              <div className="font-serif text-sm text-[#B5482E] mb-3">
                Subject: <span className="font-medium">{selectedSubject.name}</span>
              </div>

              {/* Input Display */}
              <div className="flex items-center gap-2 mb-2.5">
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === '' || /^\d{0,2}(\.\d{0,2})?$/.test(v)) {
                      const n = parseFloat(v);
                      if (v === '' || Number.isNaN(n) || n <= 10) setInputVal(v);
                    }
                  }}
                  placeholder="0.00"
                  className="flex-1 bg-[#F4F1EA] border border-[#E2DDD2] rounded-[10px] px-3.5 py-2.5 font-label text-lg text-[#1C1A17] text-center focus:outline-none focus:border-[#B5482E]"
                />
                <button
                  type="button"
                  onClick={() => handleKeypadPress('CLEAR')}
                  className="p-3 rounded-[10px] bg-[#F4F1EA] border border-[#E2DDD2] text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Optional note */}
              <input
                type="text"
                value={inputNote}
                onChange={(e) => setInputNote(e.target.value)}
                placeholder="Note (optional)..."
                className="w-full bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-3 py-1.5 font-serif text-sm text-[#1C1A17] mb-3.5 focus:outline-none focus:border-[#B5482E]"
              />

              {/* Keypad */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {['9', '0', '.', 'BACK', '5', '6', '7', '8', '1', '2', '3', '4'].map((k) =>
                  k === 'BACK' ? (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleKeypadPress('BACK')}
                      className="h-12 rounded-full bg-[#4F7A4A] text-[#FBFAF6] flex items-center justify-center hover:bg-[#3F633B] cursor-pointer"
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleKeypadPress(k)}
                      className="h-12 rounded-full bg-[#F4F1EA] border border-[#E2DDD2] font-label text-base text-[#1C1A17] hover:bg-[#E9D9D2]/60 hover:border-[#B5482E]/40 cursor-pointer"
                    >
                      {k}
                    </button>
                  )
                )}
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="font-label text-[11px] py-2.5 rounded-[10px] border border-[#E2DDD2] bg-[#F4F1EA] text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
                >
                  CLOSE
                </button>
                <button
                  type="button"
                  onClick={handleSaveScore}
                  className="font-label text-[11px] py-2.5 rounded-[10px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] font-medium cursor-pointer"
                >
                  UPDATE →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ──────────── MAIN OVERVIEW (Cards / Report Table + Chart + Insights) ────────────
  return (
    <div className="space-y-6">
      {/* Top Summary Card */}
      <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2DDD2] mb-5">
          <div>
            <div className="font-label text-[10px] text-[#8F8A80]">
              CLASS 12/15 · 2026–2027 · SYNCED ON SUPABASE
            </div>
            <h2 className="font-serif text-2xl font-medium text-[#1C1A17] mt-0.5">
              Academic Results
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Term switcher */}
            <div className="inline-flex bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] p-0.5">
              {(['HK1', 'HK2'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTermFilter(t)}
                  className={`font-label text-[11px] px-3 py-1 rounded-[6px] cursor-pointer ${
                    termFilter === t
                      ? 'bg-[#FBFAF6] text-[#B5482E] shadow-xs font-medium'
                      : 'text-[#8F8A80] hover:text-[#1C1A17]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* View mode */}
            <div className="inline-flex bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`font-label text-[11px] px-3 py-1 rounded-[6px] cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-[#FBFAF6] text-[#1C1A17] shadow-xs font-medium'
                    : 'text-[#8F8A80]'
                }`}
              >
                CARDS
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`font-label text-[11px] px-3 py-1 rounded-[6px] cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#FBFAF6] text-[#1C1A17] shadow-xs font-medium'
                    : 'text-[#8F8A80]'
                }`}
              >
                REPORT TABLE
              </button>
            </div>
          </div>
        </div>

        {/* Center TBM Ring + KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3.5 text-center sm:text-left">
            <div className="font-label text-[10px] text-[#8F8A80]">COMPLETED SUBJECTS</div>
            <div className="font-serif text-2xl font-medium text-[#1C1A17] mt-1">
              {summary.officialCount} / {termSubjects.length} subjects
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <div className="w-28 h-28 rounded-full border-[3px] border-[#4F7A4A]/50 bg-[#DDE7DA]/35 flex flex-col items-center justify-center shadow-inner">
              <span className="font-serif text-3xl font-semibold text-[#1C1A17] leading-none">
                {displayOverall !== null ? displayOverall.toFixed(2) : '—'}
              </span>
              <span className="font-label text-[9px] text-[#4F7A4A] mt-1.5">
                {summary.officialCount === termSubjects.length && termSubjects.length > 0
                  ? 'FINAL GPA'
                  : 'PROVISIONAL GPA'}
              </span>
            </div>
          </div>

          <div className="bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[10px] px-4 py-3.5 text-center sm:text-right">
            <div className="font-label text-[10px] text-[#8F8A80]">WEIGHT FORMULA</div>
            <div className="font-label text-[11px] text-[#1C1A17] mt-1.5">
              REG ×1 · MID ×2 · FIN ×3
            </div>
          </div>
        </div>
      </section>

      {/* Cards or Classic Table */}
      <section className="bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DDD2] mb-4">
          <h3 className="font-serif text-xl font-medium text-[#1C1A17]">
            {viewMode === 'cards' ? 'Subjects' : 'Report Table'}
          </h3>
          {!isAddingSubject && (
            <button
              type="button"
              onClick={() => setIsAddingSubject(true)}
              className="inline-flex items-center gap-1.5 font-label text-[11px] px-3 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] hover:bg-[#9E3D26] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD SUBJECT</span>
            </button>
          )}
        </div>

        {isAddingSubject && (
          <form onSubmit={handleAddSubject} className="flex flex-wrap items-center gap-2 mb-4">
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="New subject name..."
              autoFocus
              className="flex-1 min-w-[200px] bg-[#F4F1EA] border border-[#E2DDD2] rounded-[8px] px-3 py-1.5 font-serif text-sm text-[#1C1A17] focus:outline-none focus:border-[#B5482E]"
            />
            <button
              type="submit"
              className="font-label text-[11px] px-3.5 py-1.5 rounded-[8px] bg-[#B5482E] text-[#FBFAF6] cursor-pointer"
            >
              CREATE
            </button>
            <button
              type="button"
              onClick={() => setIsAddingSubject(false)}
              className="font-label text-[11px] px-2.5 py-1.5 text-[#8F8A80] hover:text-[#1C1A17] cursor-pointer"
            >
              CANCEL
            </button>
          </form>
        )}

        {viewMode === 'cards' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {summary.computed.map(({ sub, calc }) => {
              const score = calc.official ?? calc.provisional;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedId(sub.id)}
                  className="group text-left bg-[#F4F1EA]/70 border border-[#E2DDD2] rounded-[12px] overflow-hidden hover:border-[#B5482E]/60 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col"
                >
                  <div className="h-1.5 w-full" style={{ backgroundColor: sub.accent }} />
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div className="font-serif text-[15px] font-medium text-[#1C1A17] group-hover:text-[#B5482E] transition-colors">
                      {sub.name}
                    </div>
                    <div className="mt-3">
                      <div className="font-label text-xl font-semibold text-[#1C1A17]">
                        {score !== null ? score.toFixed(2) : '—'}
                      </div>
                      <div className="font-label text-[9px] text-[#8F8A80] mt-0.5">
                        {calc.hasAll ? 'FINAL AVG' : 'MISSING FINAL'}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD2] bg-[#F4F1EA]/60">
                  <th className="px-4 py-2.5 font-label text-[11px] text-[#8F8A80]">SUBJECT</th>
                  <th className="px-4 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">
                    REG (×1)
                  </th>
                  <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">
                    MID (×2)
                  </th>
                  <th className="px-3 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">
                    FIN (×3)
                  </th>
                  <th className="px-4 py-2.5 font-label text-[11px] text-[#8F8A80] text-center">
                    AVG
                  </th>
                </tr>
              </thead>
              <tbody>
                {summary.computed.map(({ sub, calc }) => (
                  <tr
                    key={sub.id}
                    onClick={() => setSelectedId(sub.id)}
                    className="border-b border-[#E2DDD2]/70 last:border-b-0 hover:bg-[#F4F1EA]/60 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-serif text-[15px] font-medium text-[#1C1A17]">
                      {sub.name}
                    </td>
                    <td className="px-4 py-3 font-label text-xs text-[#1C1A17] text-center">
                      {sub.dgtx.length > 0
                        ? sub.dgtx.map((s) => formatNum(s.value)).join('  ')
                        : '—'}
                    </td>
                    <td className="px-3 py-3 font-label text-xs text-[#1C1A17] text-center">
                      {formatNum(calc.gkVal)}
                    </td>
                    <td className="px-3 py-3 font-label text-xs text-center font-medium text-[#B5482E]">
                      {calc.ckVal !== null ? formatNum(calc.ckVal) : ''}
                    </td>
                    <td className="px-4 py-3 font-label text-xs text-center font-semibold text-[#4F7A4A]">
                      {calc.official !== null ? formatNum(calc.official) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Evaluation Chart + Auto Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bar Chart */}
        <section className="lg:col-span-7 bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5">
          <div className="mb-4">
            <h3 className="font-serif text-lg font-medium text-[#1C1A17]">
              Performance Chart
            </h3>
            <p className="font-label text-[10px] text-[#8F8A80] mt-0.5">
              GREEN: FINAL AVG · BRICK: PROVISIONAL (MISSING FINAL)
            </p>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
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
                <ReferenceLine y={8} stroke="#A58C3C" strokeDasharray="4 4" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBFAF6',
                    borderColor: '#E2DDD2',
                    borderRadius: '8px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    color: '#1C1A17',
                  }}
                  formatter={(value: number) => [`${value.toFixed(1)} / 10`, 'Score']}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.isOfficial ? '#4F7A4A' : '#B5482E'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Auto Recommendations */}
        <section className="lg:col-span-5 bg-[#FBFAF6]/95 border border-[#E2DDD2] rounded-[12px] shadow-[0_1px_3px_rgba(28,26,23,0.04)] p-5 space-y-4">
          <h3 className="font-serif text-lg font-medium text-[#1C1A17]">
            Auto Insights
          </h3>

          {/* Strong subjects */}
          <div className="p-3.5 rounded-[10px] border border-[#4F7A4A]/30 bg-[#DDE7DA]/35">
            <div className="flex items-center gap-1.5 font-label text-[10px] font-semibold text-[#4F7A4A] mb-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>TOP SUBJECTS (≥ 9.0)</span>
            </div>
            <p className="font-serif text-sm text-[#1C1A17]">
              {summary.strong.length > 0
                ? summary.strong
                    .map(
                      (c) =>
                        `${c.sub.name} (${(c.calc.official ?? c.calc.provisional)?.toFixed(1)})`
                    )
                    .join(', ')
                : 'No subjects ≥ 9.0 yet.'}
            </p>
          </div>

          {/* Need improvement */}
          <div className="p-3.5 rounded-[10px] border border-[#B5482E]/30 bg-[#E9D9D2]/40">
            <div className="flex items-center gap-1.5 font-label text-[10px] font-semibold text-[#B5482E] mb-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>NEEDS IMPROVEMENT</span>
            </div>
            <p className="font-serif text-sm text-[#1C1A17]">
              {summary.needImprove.length > 0
                ? summary.needImprove
                    .map((c) => {
                      const s = (c.calc.official ?? c.calc.provisional)?.toFixed(1);
                      const note =
                        c.calc.ckVal !== null &&
                        c.calc.gkVal !== null &&
                        c.calc.ckVal < c.calc.gkVal - 1.5
                          ? `Final ${c.calc.ckVal} dropped vs Midterm`
                          : `Avg ${s}`;
                      return `${c.sub.name} (${note})`;
                    })
                    .join(' · ')
                : 'All subjects are steady ≥ 8.5!'}
            </p>
          </div>

          {/* Needed CK targets */}
          {summary.pendingCk.length > 0 && (
            <div className="p-3.5 rounded-[10px] border border-[#E2DDD2] bg-[#F4F1EA]/70">
              <div className="flex items-center gap-1.5 font-label text-[10px] font-semibold text-[#A58C3C] mb-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>FINAL EXAM NEEDED FOR 9.0 AVG</span>
              </div>
              <div className="space-y-1">
                {summary.pendingCk.slice(0, 4).map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center justify-between font-serif text-sm text-[#1C1A17]"
                  >
                    <span>{p.name}</span>
                    <span className="font-label text-[11px] text-[#8F8A80]">
                      Final ≥ {p.need9 !== null ? Math.max(0, p.need9).toFixed(1) : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
