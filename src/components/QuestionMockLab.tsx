import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Flame,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import { NEET_PRACTICE_BANK } from '../data/seedData';
import type { AppState, MockTestEntry, Subject } from '../types/neet';
import {
  calculateMockTotals,
  calculateNeetScore,
  computeMockStats,
  validateMockSubjectInput,
} from '../utils/gamification';
import { playSoftMiss } from '../utils/sound';

interface QuestionMockLabProps {
  state: AppState;
  onAddMock: (mock: Omit<MockTestEntry, 'id'>) => void;
  onDeleteMock: (mockId: string) => void;
  onPracticeCorrect: (subject: Subject, summary: string) => void;
  onBankRapidSession: (payload: {
    subject: Subject;
    correct: number;
    wrong: number;
    skipped: number;
  }) => void;
}

type LabView = 'mocks' | 'drill' | 'counter';

const MISTAKE_TAGS: MockTestEntry['mistakeTag'][] = [
  'Silly Mistakes',
  'Conceptual Gap',
  'Time Pressure',
  'Formula Slip',
  'Balanced',
];

const SUBJECTS: Subject[] = ['Biology', 'Chemistry', 'Physics'];

export function QuestionMockLab({
  state,
  onAddMock,
  onDeleteMock,
  onPracticeCorrect,
  onBankRapidSession,
}: QuestionMockLabProps) {
  const [labView, setLabView] = useState<LabView>('mocks');

  // --- Mock Logger state ---
  const [showMockForm, setShowMockForm] = useState(false);
  const [mockTitle, setMockTitle] = useState('');
  const [mockDate, setMockDate] = useState('2026-12-04');
  const [mockType, setMockType] = useState<MockTestEntry['type']>('Full Syllabus');
  const [phyCorrect, setPhyCorrect] = useState('35');
  const [phyWrong, setPhyWrong] = useState('5');
  const [phyTotal, setPhyTotal] = useState('45');
  const [chemCorrect, setChemCorrect] = useState('38');
  const [chemWrong, setChemWrong] = useState('4');
  const [chemTotal, setChemTotal] = useState('45');
  const [bioCorrect, setBioCorrect] = useState('82');
  const [bioWrong, setBioWrong] = useState('5');
  const [bioTotal, setBioTotal] = useState('90');
  const [mistakeTag, setMistakeTag] = useState<MockTestEntry['mistakeTag']>('Silly Mistakes');
  const [mockNotes, setMockNotes] = useState('');
  const [mockError, setMockError] = useState<string | null>(null);

  // --- Live Practice Drill state ---
  const [drillFilter, setDrillFilter] = useState<'All' | Subject>('All');
  const [drillIndex, setDrillIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [drillScore, setDrillScore] = useState(0);
  const [drillStreak, setDrillStreak] = useState(0);
  const [drillAnswered, setDrillAnswered] = useState(0);
  const [drillCorrectCount, setDrillCorrectCount] = useState(0);

  // --- Rapid Book MCQ Counter state ---
  const [counterSubject, setCounterSubject] = useState<Subject>('Biology');
  const [rapidCorrect, setRapidCorrect] = useState(0);
  const [rapidWrong, setRapidWrong] = useState(0);
  const [rapidSkipped, setRapidSkipped] = useState(0);
  const [rapidStreak, setRapidStreak] = useState(0);

  const mockStats = useMemo(() => computeMockStats(state.mocks), [state.mocks]);

  const previewScore = useMemo(() => {
    const p = calculateNeetScore(Number(phyCorrect) || 0, Number(phyWrong) || 0, Number(phyTotal) || 45);
    const c = calculateNeetScore(Number(chemCorrect) || 0, Number(chemWrong) || 0, Number(chemTotal) || 45);
    const b = calculateNeetScore(Number(bioCorrect) || 0, Number(bioWrong) || 0, Number(bioTotal) || 90);
    return {
      total: p.score + c.score + b.score,
      max: p.maxScore + c.maxScore + b.maxScore,
    };
  }, [phyCorrect, phyWrong, phyTotal, chemCorrect, chemWrong, chemTotal, bioCorrect, bioWrong, bioTotal]);

  const handleSaveMock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mockTitle.trim()) {
      setMockError('Enter a mock test title (e.g., Allen Major Test #5).');
      return;
    }

    const physics = {
      correct: Number(phyCorrect),
      wrong: Number(phyWrong),
      total: Number(phyTotal),
    };
    const chemistry = {
      correct: Number(chemCorrect),
      wrong: Number(chemWrong),
      total: Number(chemTotal),
    };
    const biology = {
      correct: Number(bioCorrect),
      wrong: Number(bioWrong),
      total: Number(bioTotal),
    };

    const phyErr = validateMockSubjectInput(physics);
    if (phyErr) {
      setMockError(`Physics: ${phyErr}`);
      return;
    }
    const chemErr = validateMockSubjectInput(chemistry);
    if (chemErr) {
      setMockError(`Chemistry: ${chemErr}`);
      return;
    }
    const bioErr = validateMockSubjectInput(biology);
    if (bioErr) {
      setMockError(`Biology: ${bioErr}`);
      return;
    }

    setMockError(null);
    onAddMock({
      title: mockTitle.trim(),
      date: mockDate,
      type: mockType,
      physics,
      chemistry,
      biology,
      mistakeTag,
      notes: mockNotes.trim() || 'Reviewed error log after test.',
    });

    setMockTitle('');
    setMockNotes('');
    setShowMockForm(false);
  };

  // Practice drill helpers
  const filteredQuestions = useMemo(() => {
    if (drillFilter === 'All') return NEET_PRACTICE_BANK;
    return NEET_PRACTICE_BANK.filter((q) => q.subject === drillFilter);
  }, [drillFilter]);

  const activeQuestion = filteredQuestions[drillIndex % filteredQuestions.length];

  const handleChooseOption = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    setDrillAnswered((c) => c + 1);
    if (idx === activeQuestion.correctIndex) {
      setDrillScore((s) => s + 4);
      setDrillStreak((s) => s + 1);
      setDrillCorrectCount((c) => c + 1);
      onPracticeCorrect(
        activeQuestion.subject,
        `Nailed NEET drill Q on ${activeQuestion.chapter} (+4)`
      );
    } else {
      setDrillScore((s) => s - 1);
      setDrillStreak(0);
      playSoftMiss(state.soundEnabled);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setDrillIndex((prev) => (prev + 1) % filteredQuestions.length);
  };

  // Rapid counter helpers
  const rapidTotal = rapidCorrect + rapidWrong + rapidSkipped;
  const rapidScore = rapidCorrect * 4 - rapidWrong;
  const rapidAccuracy =
    rapidCorrect + rapidWrong === 0
      ? 0
      : Math.round((rapidCorrect / (rapidCorrect + rapidWrong)) * 100);

  const handleBankRapid = () => {
    if (rapidCorrect + rapidWrong === 0) return;
    onBankRapidSession({
      subject: counterSubject,
      correct: rapidCorrect,
      wrong: rapidWrong,
      skipped: rapidSkipped,
    });
    setRapidCorrect(0);
    setRapidWrong(0);
    setRapidSkipped(0);
    setRapidStreak(0);
  };

  const chronologicalMocks = useMemo(() => [...state.mocks].reverse(), [state.mocks]);

  return (
    <div className="space-y-7">
      {/* Header + Segmented View Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b-[1.5px] border-[#111113] pb-5 sm:flex-row sm:items-end dark:border-zinc-700">
        <div>
          <span className="ed-label">NEET 720 Scale · +4 / -1 Engine</span>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#111113] uppercase sm:text-4xl dark:text-[#F8F7F4]">
            Question &amp; Mock Lab
          </h1>
          <p className="mt-1.5 text-xs text-[#45454C] dark:text-zinc-400">
            Track official +4/-1 mock trajectories, solve high-yield NCERT drills, or rapid-log
            questions from your books.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Question and Mock Lab views"
          className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
        >
          <button
            type="button"
            role="tab"
            aria-selected={labView === 'mocks'}
            onClick={() => setLabView('mocks')}
            className={`px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
              labView === 'mocks'
                ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Mock Analytics
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={labView === 'drill'}
            onClick={() => setLabView('drill')}
            className={`px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
              labView === 'drill'
                ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Quick Practice Drill
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={labView === 'counter'}
            onClick={() => setLabView('counter')}
            className={`px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
              labView === 'counter'
                ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Book MCQ Counter
          </button>
        </div>
      </div>

      {/* VIEW 1: MOCK ANALYTICS */}
      {labView === 'mocks' && (
        <div className="space-y-7">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div className="ed-card p-6">
              <div className="ed-label">Personal Best</div>
              <div className="ed-big-stat mt-3 text-4xl text-[#111113] dark:text-[#F8F7F4]">
                {mockStats.bestScore ?? '—'}
              </div>
              <div className="mt-1.5 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                OUT OF 720
              </div>
            </div>

            <div className="ed-card p-6">
              <div className="ed-label">Average Score</div>
              <div className="ed-big-stat mt-3 text-4xl text-[#111113] dark:text-[#F8F7F4]">
                {mockStats.averageScore ?? '—'}
              </div>
              <div className="mt-1.5 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                OUT OF 720
              </div>
            </div>

            <div className="ed-card p-6">
              <div className="ed-label">Average Accuracy</div>
              <div className="ed-big-stat mt-3 text-4xl text-[#111113] dark:text-[#F8F7F4]">
                {mockStats.avgAccuracy !== null ? `${mockStats.avgAccuracy}%` : '—'}
              </div>
              <div className="mt-1.5 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                ATTEMPTED ACCURACY
              </div>
            </div>

            <div className="ed-card p-6">
              <div className="ed-label">Gap to Goal ({state.targetScore})</div>
              <div className="ed-big-stat mt-3 text-4xl text-[#FF3E00]">
                {mockStats.bestScore !== null
                  ? Math.max(0, state.targetScore - mockStats.bestScore)
                  : '—'}
              </div>
              <div className="mt-1.5 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                MARKS REMAINING
              </div>
            </div>
          </div>

          {/* Score Trajectory + Log Button */}
          <section className="ed-card p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="ed-label">Score Trajectory (NEET 720 Scale)</h2>
                <p className="mt-1 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                  Target line at {state.targetScore}/720 · Logging a mock awards Boss XP (+250 XP)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMockForm((s) => !s)}
                className="ed-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {showMockForm ? 'Close Form' : 'Log Mock Test'}
              </button>
            </div>

            {/* Inline Mock Entry Form */}
            {showMockForm && (
              <form
                onSubmit={handleSaveMock}
                className="mt-6 space-y-5 border-y-[1.5px] border-[#111113] py-6 dark:border-zinc-700"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="mock-title" className="ed-label block">
                      Mock Test Name
                    </label>
                    <input
                      id="mock-title"
                      type="text"
                      value={mockTitle}
                      onChange={(e) => setMockTitle(e.target.value)}
                      placeholder="e.g., Allen Major Test #05"
                      className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                    />
                  </div>
                  <div>
                    <label htmlFor="mock-date" className="ed-label block">
                      Date Taken
                    </label>
                    <input
                      id="mock-date"
                      type="date"
                      value={mockDate}
                      onChange={(e) => setMockDate(e.target.value)}
                      className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs text-[#111113] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                    />
                  </div>
                  <div>
                    <label htmlFor="mock-type" className="ed-label block">
                      Syllabus Scope
                    </label>
                    <select
                      id="mock-type"
                      value={mockType}
                      onChange={(e) => setMockType(e.target.value as MockTestEntry['type'])}
                      className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-[#F8F7F4] px-3 py-2 font-mono text-xs text-[#111113] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:bg-[#18181B] dark:text-[#F8F7F4]"
                    >
                      <option value="Full Syllabus">Full Syllabus</option>
                      <option value="Part Syllabus">Part Syllabus</option>
                    </select>
                  </div>
                </div>

                {/* Subject breakdown inputs */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {/* Physics */}
                  <div className="space-y-2.5 border-[1.5px] border-[#111113] p-4 dark:border-zinc-600">
                    <div className="font-mono text-xs font-bold uppercase tracking-[0.08em]">
                      Physics (+4 / -1)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="phy-correct" className="ed-label block">
                          Correct
                        </label>
                        <input
                          id="phy-correct"
                          type="number"
                          min={0}
                          value={phyCorrect}
                          onChange={(e) => setPhyCorrect(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="phy-wrong" className="ed-label block">
                          Wrong
                        </label>
                        <input
                          id="phy-wrong"
                          type="number"
                          min={0}
                          value={phyWrong}
                          onChange={(e) => setPhyWrong(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="phy-total" className="ed-label block">
                          Total Qs
                        </label>
                        <input
                          id="phy-total"
                          type="number"
                          min={1}
                          value={phyTotal}
                          onChange={(e) => setPhyTotal(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Chemistry */}
                  <div className="space-y-2.5 border-[1.5px] border-[#111113] p-4 dark:border-zinc-600">
                    <div className="font-mono text-xs font-bold uppercase tracking-[0.08em]">
                      Chemistry (+4 / -1)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="chem-correct" className="ed-label block">
                          Correct
                        </label>
                        <input
                          id="chem-correct"
                          type="number"
                          min={0}
                          value={chemCorrect}
                          onChange={(e) => setChemCorrect(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="chem-wrong" className="ed-label block">
                          Wrong
                        </label>
                        <input
                          id="chem-wrong"
                          type="number"
                          min={0}
                          value={chemWrong}
                          onChange={(e) => setChemWrong(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="chem-total" className="ed-label block">
                          Total Qs
                        </label>
                        <input
                          id="chem-total"
                          type="number"
                          min={1}
                          value={chemTotal}
                          onChange={(e) => setChemTotal(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Biology */}
                  <div className="space-y-2.5 border-[1.5px] border-[#111113] p-4 dark:border-zinc-600">
                    <div className="font-mono text-xs font-bold uppercase tracking-[0.08em]">
                      Biology (+4 / -1)
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor="bio-correct" className="ed-label block">
                          Correct
                        </label>
                        <input
                          id="bio-correct"
                          type="number"
                          min={0}
                          value={bioCorrect}
                          onChange={(e) => setBioCorrect(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="bio-wrong" className="ed-label block">
                          Wrong
                        </label>
                        <input
                          id="bio-wrong"
                          type="number"
                          min={0}
                          value={bioWrong}
                          onChange={(e) => setBioWrong(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="bio-total" className="ed-label block">
                          Total Qs
                        </label>
                        <input
                          id="bio-total"
                          type="number"
                          min={1}
                          value={bioTotal}
                          onChange={(e) => setBioTotal(e.target.value)}
                          className="mt-1 w-full border border-[#111113] bg-transparent px-2 py-1.5 font-mono text-sm font-bold tabular-nums dark:border-zinc-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="mock-mistake-tag" className="ed-label block">
                      Primary Mistake Pattern
                    </label>
                    <select
                      id="mock-mistake-tag"
                      value={mistakeTag}
                      onChange={(e) =>
                        setMistakeTag(e.target.value as MockTestEntry['mistakeTag'])
                      }
                      className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-[#F8F7F4] px-3 py-2 font-mono text-xs text-[#111113] dark:border-zinc-600 dark:bg-[#18181B] dark:text-[#F8F7F4]"
                    >
                      {MISTAKE_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="mock-notes" className="ed-label block">
                      Post-Mock Takeaway
                    </label>
                    <input
                      id="mock-notes"
                      type="text"
                      value={mockNotes}
                      onChange={(e) => setMockNotes(e.target.value)}
                      placeholder="e.g., Revise NCERT Inorganic exceptions before next mock"
                      className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] dark:border-zinc-600 dark:text-[#F8F7F4]"
                    />
                  </div>
                </div>

                {mockError && (
                  <p role="alert" className="font-mono text-xs font-bold text-[#FF3E00]">
                    {mockError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="font-mono text-xs uppercase text-[#5C5C63] dark:text-zinc-400">
                    Calculated NEET Score:{' '}
                    <span className="font-display text-lg font-extrabold tabular-nums text-[#FF3E00]">
                      {previewScore.total} / {previewScore.max}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMockForm(false)}
                      className="ed-btn px-4 py-2 text-xs"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="ed-btn-primary px-5 py-2 text-xs">
                      Save Mock &amp; Claim XP
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* SVG Trajectory Chart */}
            {chronologicalMocks.length > 0 ? (
              <div className="mt-6 overflow-x-auto border border-[#111113]/25 p-4 dark:border-zinc-700">
                <svg
                  viewBox="0 0 680 210"
                  className="h-52 w-full min-w-[460px]"
                  role="img"
                  aria-label="Mock test score progression line chart"
                >
                  {[400, 500, 600, 720].map((mark) => {
                    const y = 180 - ((mark - 360) / 360) * 150;
                    return (
                      <g key={mark}>
                        <line
                          x1="44"
                          x2="656"
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          strokeDasharray="3 4"
                          className="text-[#111113]/20 dark:text-zinc-700"
                        />
                        <text
                          x="36"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-[#5C5C63] font-mono text-[10px] font-bold dark:fill-zinc-400"
                        >
                          {mark}
                        </text>
                      </g>
                    );
                  })}

                  {/* Target goal reference line */}
                  {(() => {
                    const clampedGoal = Math.max(360, Math.min(720, state.targetScore));
                    const goalY = 180 - ((clampedGoal - 360) / 360) * 150;
                    return (
                      <g>
                        <line
                          x1="44"
                          x2="656"
                          y1={goalY}
                          y2={goalY}
                          stroke="#FF3E00"
                          strokeWidth="1.5"
                          strokeDasharray="5 4"
                        />
                        <text
                          x="652"
                          y={goalY - 6}
                          textAnchor="end"
                          className="fill-[#FF3E00] font-mono text-[10px] font-bold"
                        >
                          TARGET {state.targetScore}
                        </text>
                      </g>
                    );
                  })()}

                  {/* Plotted line + Swiss architectural nodes */}
                  {(() => {
                    const pts = chronologicalMocks.map((mock, idx) => {
                      const totals = calculateMockTotals(mock);
                      const normalized = Math.max(360, Math.min(720, totals.totalScore));
                      const x =
                        chronologicalMocks.length === 1
                          ? 350
                          : 72 + (idx / (chronologicalMocks.length - 1)) * 556;
                      const y = 180 - ((normalized - 360) / 360) * 150;
                      return { x, y, score: totals.totalScore, title: mock.title, date: mock.date };
                    });
                    const poly = pts.map((p) => `${p.x},${p.y}`).join(' ');
                    return (
                      <>
                        {pts.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            className="text-[#111113] dark:text-[#F8F7F4]"
                            points={poly}
                          />
                        )}
                        {pts.map((p, idx) => (
                          <g key={`${p.title}-${idx}`}>
                            <rect
                              x={p.x - 4.5}
                              y={p.y - 4.5}
                              width="9"
                              height="9"
                              fill="#FF3E00"
                            />
                            <text
                              x={p.x}
                              y={p.y - 12}
                              textAnchor="middle"
                              className="fill-[#111113] font-mono text-[11px] font-bold dark:fill-[#F8F7F4]"
                            >
                              {p.score}
                            </text>
                            <text
                              x={p.x}
                              y="198"
                              textAnchor="middle"
                              className="fill-[#5C5C63] font-mono text-[10px] font-bold dark:fill-zinc-400"
                            >
                              {p.date.slice(5)}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>
            ) : (
              <div className="mt-6 border border-dashed border-[#111113]/40 py-10 text-center dark:border-zinc-700">
                <ClipboardList className="mx-auto h-6 w-6 text-[#5C5C63]" aria-hidden="true" />
                <p className="mt-2 font-mono text-xs font-bold uppercase">No mock tests logged yet</p>
                <p className="mt-1 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                  Log your first mock test to plot your NEET 720 score trajectory.
                </p>
              </div>
            )}
          </section>

          {/* Mock History Table */}
          <section className="ed-card overflow-hidden">
            <div className="border-b-[1.5px] border-[#111113] px-6 py-4 dark:border-zinc-700">
              <h2 className="ed-label">Mock Test Ledger</h2>
            </div>

            {state.mocks.length === 0 ? (
              <div className="px-6 py-8 text-center font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                Your completed mocks and mistake reflections will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#111113]/25 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#5C5C63] dark:border-zinc-700 dark:text-zinc-400">
                    <tr>
                      <th className="px-6 py-3.5">Test &amp; Reflection</th>
                      <th className="px-4 py-3.5 text-right">Physics</th>
                      <th className="px-4 py-3.5 text-right">Chemistry</th>
                      <th className="px-4 py-3.5 text-right">Biology</th>
                      <th className="px-4 py-3.5 text-right">Total</th>
                      <th className="px-4 py-3.5 text-right">Accuracy</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#111113]/15 dark:divide-zinc-800">
                    {state.mocks.map((mock) => {
                      const t = calculateMockTotals(mock);
                      return (
                        <tr
                          key={mock.id}
                          className="transition-colors hover:bg-[#111113]/[0.03] dark:hover:bg-zinc-900"
                        >
                          <td className="px-6 py-4">
                            <div className="font-mono text-sm font-bold text-[#111113] dark:text-[#F8F7F4]">
                              {mock.title}
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
                              {mock.date} · {mock.type} · Focus fix: {mock.mistakeTag}
                            </div>
                            {mock.notes && (
                              <div className="mt-1 font-mono text-xs text-[#45454C] dark:text-zinc-300">
                                {mock.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-right font-mono font-bold tabular-nums">
                            {t.physicsScore}
                          </td>
                          <td className="px-4 py-4 text-right font-mono font-bold tabular-nums">
                            {t.chemistryScore}
                          </td>
                          <td className="px-4 py-4 text-right font-mono font-bold tabular-nums">
                            {t.biologyScore}
                          </td>
                          <td className="px-4 py-4 text-right font-mono text-sm font-bold tabular-nums text-[#FF3E00]">
                            {t.totalScore}/{t.maxScore}
                          </td>
                          <td className="px-4 py-4 text-right font-mono font-bold tabular-nums">
                            {t.accuracy}%
                          </td>
                          <td className="px-4 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteMock(mock.id)}
                              aria-label={`Delete mock test ${mock.title}`}
                              className="ed-btn p-1.5 text-[#5C5C63] hover:border-[#FF3E00] hover:bg-[#FF3E00] hover:text-white dark:text-zinc-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* VIEW 2: LIVE NEET PRACTICE DRILL */}
      {labView === 'drill' && activeQuestion && (
        <section className="ed-card p-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111113]/20 pb-5 dark:border-zinc-700">
            <div
              role="group"
              aria-label="Filter practice questions by subject"
              className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
            >
              {(['All', ...SUBJECTS] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setDrillFilter(subj);
                    setDrillIndex(0);
                    setSelectedOption(null);
                  }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                    drillFilter === subj
                      ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                      : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 font-mono text-xs font-bold tabular-nums">
              <span className="text-[#5C5C63] dark:text-zinc-400">
                DRILL SCORE:{' '}
                <strong data-testid="drill-score" className="text-[#FF3E00]">
                  {drillScore >= 0 ? `+${drillScore}` : drillScore}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 text-[#111113] dark:text-[#F8F7F4]">
                <Flame className="h-3.5 w-3.5 text-[#FF3E00]" aria-hidden="true" />
                STREAK {drillStreak}
              </span>
              <span className="text-[#5C5C63] dark:text-zinc-400">
                {drillCorrectCount}/{drillAnswered} CORRECT
              </span>
            </div>
          </div>

          <div className="mt-6 max-w-3xl">
            <div className="ed-label">
              {activeQuestion.subject} · {activeQuestion.chapter} · {activeQuestion.source}
            </div>

            <h2 className="mt-3 font-mono text-lg font-bold leading-snug text-[#111113] dark:text-[#F8F7F4]">
              {activeQuestion.question}
            </h2>

            <div className="mt-5 space-y-3">
              {activeQuestion.options.map((opt, idx) => {
                const letter = ['A', 'B', 'C', 'D'][idx];
                const isSelected = selectedOption === idx;
                const isCorrect = idx === activeQuestion.correctIndex;
                let styleClass =
                  'border-[1.5px] border-[#111113] bg-transparent text-[#111113] hover:bg-[#111113] hover:text-[#F8F7F4] dark:border-zinc-600 dark:text-[#F8F7F4] dark:hover:bg-[#F8F7F4] dark:hover:text-[#111113]';

                if (selectedOption !== null) {
                  if (isCorrect) {
                    styleClass =
                      'border-[1.5px] border-[#15803D] bg-[#DCFCE7] text-[#14532D] dark:border-emerald-400 dark:bg-emerald-950/70 dark:text-emerald-100';
                  } else if (isSelected && !isCorrect) {
                    styleClass =
                      'border-[1.5px] border-[#FF3E00] bg-[#FFE8E0] text-[#7A1E00] dark:border-[#FF551F] dark:bg-red-950/60 dark:text-red-100';
                  } else {
                    styleClass =
                      'border border-[#111113]/20 text-[#8A8A92] dark:border-zinc-800 dark:text-zinc-500';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selectedOption !== null}
                    onClick={() => handleChooseOption(idx)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left font-mono text-xs font-bold transition-colors ${styleClass}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="opacity-70">[{letter}]</span>
                      <span>{opt}</span>
                    </span>
                    {selectedOption !== null && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        +4 CORRECT
                      </span>
                    )}
                    {selectedOption !== null && isSelected && !isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[#FF3E00]">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        -1 INCORRECT
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="ed-card-inverted mt-6 p-5">
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#FF6B3D]">
                  NCERT Concept Note
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-[#F8F7F4]/90">
                  {activeQuestion.explanation}
                </p>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="ed-btn-accent px-4 py-2 text-xs"
                  >
                    Next Question
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* VIEW 3: RAPID PHYSICAL BOOK MCQ COUNTER */}
      {labView === 'counter' && (
        <section className="ed-card p-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111113]/20 pb-5 dark:border-zinc-700">
            <div>
              <h2 className="ed-label">Physical Book &amp; Coaching Sheet Counter</h2>
              <p className="mt-1 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                Tap each answer as you solve from MTG, DC Pandey, or PYQ books to keep live +4/-1
                scoring and claim XP.
              </p>
            </div>

            <div
              role="group"
              aria-label="Rapid counter subject"
              className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
            >
              {SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setCounterSubject(subj)}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                    counterSubject === subj
                      ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                      : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="border-[1.5px] border-[#111113] p-5 dark:border-zinc-600">
              <div className="ed-label">Session Score</div>
              <div className="ed-big-stat mt-2 text-4xl text-[#FF3E00]">{rapidScore}</div>
            </div>
            <div className="border-[1.5px] border-[#111113] p-5 dark:border-zinc-600">
              <div className="ed-label">Attempted</div>
              <div className="ed-big-stat mt-2 text-4xl">{rapidTotal}</div>
            </div>
            <div className="border-[1.5px] border-[#111113] p-5 dark:border-zinc-600">
              <div className="ed-label">Accuracy</div>
              <div className="ed-big-stat mt-2 text-4xl">{rapidAccuracy}%</div>
            </div>
            <div className="border-[1.5px] border-[#111113] p-5 dark:border-zinc-600">
              <div className="ed-label">Answer Streak</div>
              <div className="ed-big-stat mt-2 text-4xl">{rapidStreak}</div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setRapidCorrect((c) => c + 1);
                setRapidStreak((s) => s + 1);
              }}
              className="ed-btn-primary flex flex-col items-center justify-center py-6"
            >
              <span className="font-display text-xl font-extrabold uppercase">Correct (+4)</span>
              <span className="mt-1 font-mono text-xs tabular-nums opacity-80">
                Count: {rapidCorrect}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRapidWrong((w) => w + 1);
                setRapidStreak(0);
                playSoftMiss(state.soundEnabled);
              }}
              className="ed-btn-accent flex flex-col items-center justify-center py-6"
            >
              <span className="font-display text-xl font-extrabold uppercase">Wrong (-1)</span>
              <span className="mt-1 font-mono text-xs tabular-nums opacity-90">
                Count: {rapidWrong}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setRapidSkipped((s) => s + 1)}
              className="ed-btn flex flex-col items-center justify-center py-6"
            >
              <span className="font-display text-xl font-extrabold uppercase">Skipped (0)</span>
              <span className="mt-1 font-mono text-xs tabular-nums opacity-75">
                Count: {rapidSkipped}
              </span>
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#111113]/20 pt-5 dark:border-zinc-700">
            <button
              type="button"
              onClick={() => {
                setRapidCorrect(0);
                setRapidWrong(0);
                setRapidSkipped(0);
                setRapidStreak(0);
              }}
              className="ed-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Counter
            </button>

            <button
              type="button"
              disabled={rapidCorrect + rapidWrong === 0}
              onClick={handleBankRapid}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-xs ${
                rapidCorrect + rapidWrong > 0
                  ? 'ed-btn-primary'
                  : 'cursor-not-allowed border-[1.5px] border-[#111113]/25 font-mono font-bold uppercase text-[#8A8A92] dark:border-zinc-700 dark:text-zinc-500'
              }`}
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              Bank {rapidCorrect + rapidWrong} MCQs &amp; Claim XP
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
