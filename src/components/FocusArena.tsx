import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';
import type { AppState, StudyMode, Subject } from '../types/neet';
import {
  formatTimerSeconds,
  getComboLabel,
  getComboMultiplier,
} from '../utils/gamification';

interface FocusArenaProps {
  state: AppState;
  onCompleteSprint: (payload: {
    subject: Subject;
    mode: StudyMode;
    minutes: number;
    note: string;
  }) => void;
  onQuickMicroWin: (
    type: 'ncert' | 'mcq' | 'lecture' | 'notes' | 'mcq10',
    subject: Subject
  ) => void;
  onResetCombo: () => void;
}

const PRESETS = [
  { label: '25m Sprint', minutes: 25 },
  { label: '50m Deep Block', minutes: 50 },
  { label: '90m Mock Pace', minutes: 90 },
];

const SUBJECTS: Subject[] = ['Biology', 'Chemistry', 'Physics'];
const STUDY_MODES: StudyMode[] = [
  'Reading NCERT',
  'Watching Lecture',
  'Revising Notes',
  'Solving MCQs',
  'Mock Analysis',
];

export function FocusArena({
  state,
  onCompleteSprint,
  onQuickMicroWin,
  onResetCombo,
}: FocusArenaProps) {
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [subject, setSubject] = useState<Subject>('Biology');
  const [mode, setMode] = useState<StudyMode>('Reading NCERT');
  const [sessionNote, setSessionNote] = useState('');

  // Manual offline study block form
  const [manualMinutes, setManualMinutes] = useState('45');
  const [manualSummary, setManualSummary] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const totalSeconds = selectedMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progressRatio = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setIsRunning(false);
          onCompleteSprint({
            subject,
            mode,
            minutes: selectedMinutes,
            note: sessionNote.trim() || `${selectedMinutes}m ${mode} sprint (${subject})`,
          });
          setSessionNote('');
          return selectedMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, subject, mode, selectedMinutes, sessionNote, onCompleteSprint]);

  const handleSelectPreset = (mins: number) => {
    setIsRunning(false);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(selectedMinutes * 60);
  };

  const handleClaimEarly = () => {
    const minsStudied = Math.max(5, Math.round(elapsedSeconds / 60) || selectedMinutes);
    setIsRunning(false);
    onCompleteSprint({
      subject,
      mode,
      minutes: minsStudied,
      note: sessionNote.trim() || `${minsStudied}m ${mode} block (${subject})`,
    });
    setSessionNote('');
    setSecondsLeft(selectedMinutes * 60);
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(manualMinutes);
    if (Number.isNaN(mins) || mins < 5 || mins > 360) {
      setManualError('Enter study duration between 5 and 360 minutes.');
      return;
    }
    if (!manualSummary.trim()) {
      setManualError('Add a short note of what you covered (chapter, pages, or lecture).');
      return;
    }
    setManualError(null);
    onCompleteSprint({
      subject,
      mode,
      minutes: Math.round(mins),
      note: manualSummary.trim(),
    });
    setManualSummary('');
  };

  const multiplier = getComboMultiplier(state.comboCount);
  const comboLabel = getComboLabel(state.comboCount);
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-3 border-b-[1.5px] border-[#111113] pb-5 sm:flex-row sm:items-end dark:border-zinc-700">
        <div>
          <span className="ed-label">Distraction-Free Sprint Studio</span>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#111113] uppercase sm:text-4xl dark:text-[#F8F7F4]">
            Focus Arena
          </h1>
          <p className="mt-1.5 text-xs text-[#45454C] dark:text-zinc-400">
            Run timed study blocks and tap micro-wins as you finish pages, lectures, or question
            sets.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
          <span className="font-bold tabular-nums text-[#FF3E00] dark:text-[#FF551F]">
            Combo x{state.comboCount} · {multiplier}x {comboLabel}
          </span>
          {state.comboCount > 0 && (
            <button
              type="button"
              onClick={onResetCombo}
              className="uppercase underline-offset-4 hover:text-[#111113] hover:underline dark:hover:text-white"
            >
              Reset combo
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Interactive Sprint Timer */}
        <section className="ed-card flex flex-col justify-between p-7 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Sprint duration presets"
                className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
              >
                {PRESETS.map((preset) => (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => handleSelectPreset(preset.minutes)}
                    className={`px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 ${
                      selectedMinutes === preset.minutes
                        ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                        : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Study subject"
                className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
              >
                {SUBJECTS.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => setSubject(subj)}
                    className={`px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 ${
                      subject === subj
                        ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                        : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {STUDY_MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`border-[1.5px] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 ${
                    mode === m
                      ? 'border-[#FF3E00] bg-[#FF3E00] text-[#F8F7F4]'
                      : 'border-[#111113]/30 text-[#45454C] hover:border-[#111113] hover:text-[#111113] dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Architectural Timer Dial */}
          <div className="my-8 flex flex-col items-center">
            <div className="relative flex h-64 w-64 items-center justify-center border-[1.5px] border-[#111113] bg-[#F8F7F4] dark:border-zinc-600 dark:bg-[#111113]">
              <svg className="h-56 w-56 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
                <circle
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-[#111113]/15 dark:text-zinc-800"
                />
                <circle
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="text-[#FF3E00] transition-all duration-300"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C5C63] dark:text-zinc-400">
                  {subject} · {mode}
                </span>
                <span
                  data-testid="focus-timer-display"
                  className="ed-big-stat mt-1.5 text-[2.1rem] text-[#111113] dark:text-[#F8F7F4]"
                >
                  {formatTimerSeconds(secondsLeft)}
                </span>
                <span className="mt-2 font-mono text-xs font-bold tabular-nums text-[#FF3E00]">
                  +{Math.round(selectedMinutes * 3 * multiplier)} XP
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="ed-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs whitespace-nowrap shrink-0"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Pause Sprint
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    {elapsedSeconds > 0 ? 'Resume Sprint' : 'Start Timer'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset focus timer"
                className="ed-btn inline-flex items-center gap-1.5 px-4 py-2.5 text-xs whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>

              <button
                type="button"
                onClick={handleClaimEarly}
                className="ed-btn-accent inline-flex items-center gap-1.5 px-4 py-2.5 text-xs whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Complete &amp; Claim XP
              </button>
            </div>
          </div>

          <div className="border-t border-[#111113]/20 pt-4 dark:border-zinc-700">
            <label
              htmlFor="sprint-goal-note"
              className="ed-label block"
            >
              Session Target (optional)
            </label>
            <input
              id="sprint-goal-note"
              type="text"
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
              placeholder="e.g., Finish NCERT Human Reproduction pp. 42-50 + underline diagrams"
              className="mt-2 w-full border-[1.5px] border-[#111113] bg-transparent px-3.5 py-2.5 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
            />
          </div>
        </section>

        {/* Right: Micro-Dopamine Tap Pad + Offline Block Logger */}
        <div className="space-y-7 lg:col-span-5">
          <section className="ed-card-inverted p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold uppercase tracking-tight text-[#F8F7F4]">
                Tap While You Study
              </h2>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#FF6B3D] whitespace-nowrap shrink-0">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {multiplier}x XP
              </span>
            </div>
            <p className="mt-1.5 font-mono text-xs text-[#A1A1AA]">
              Every tap awards instant XP, builds your combo multiplier, and updates quests for{' '}
              <span className="font-bold text-[#F8F7F4]">{subject}</span>.
            </p>

            {/* Combo Progression Meter */}
            <div className="mt-5">
              <div className="flex justify-between font-mono text-[11px] uppercase text-[#A1A1AA]">
                <span>Momentum ({comboLabel})</span>
                <span className="font-bold tabular-nums text-[#F8F7F4]">
                  {state.comboCount} / 10 hits
                </span>
              </div>
              <div className="mt-2 h-2 w-full border border-[#3F3F46] bg-[#09090B]">
                <div
                  className="h-full bg-[#FF3E00] transition-all duration-300"
                  style={{ width: `${Math.min(100, (state.comboCount / 10) * 100)}%` }}
                />
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => onQuickMicroWin('ncert', subject)}
                className="flex w-full items-center justify-between border border-[#3F3F46] bg-transparent px-4 py-3 text-left transition-colors hover:border-[#F8F7F4] hover:bg-[#1E1E24]"
              >
                <div>
                  <div className="font-mono text-xs font-bold text-[#F8F7F4]">
                    Finished 1 NCERT Page ({subject})
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
                    Advances NCERT daily quest
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#FF6B3D]">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  +{Math.round(15 * multiplier)} XP
                </span>
              </button>

              <button
                type="button"
                onClick={() => onQuickMicroWin('notes', subject)}
                className="flex w-full items-center justify-between border border-[#3F3F46] bg-transparent px-4 py-3 text-left transition-colors hover:border-[#F8F7F4] hover:bg-[#1E1E24]"
              >
                <div>
                  <div className="font-mono text-xs font-bold text-[#F8F7F4]">
                    Revised 1 Short-Notes / Formula Sheet
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
                    Active recall &amp; diagram check
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#FF6B3D]">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  +{Math.round(30 * multiplier)} XP
                </span>
              </button>

              <button
                type="button"
                onClick={() => onQuickMicroWin('lecture', subject)}
                className="flex w-full items-center justify-between border border-[#3F3F46] bg-transparent px-4 py-3 text-left transition-colors hover:border-[#F8F7F4] hover:bg-[#1E1E24]"
              >
                <div>
                  <div className="font-mono text-xs font-bold text-[#F8F7F4]">
                    Completed 1 Class / Video Lecture
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
                    Advances Lecture daily quest
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#FF6B3D]">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  +{Math.round(55 * multiplier)} XP
                </span>
              </button>

              <button
                type="button"
                onClick={() => onQuickMicroWin('mcq10', subject)}
                className="flex w-full items-center justify-between border border-[#3F3F46] bg-transparent px-4 py-3 text-left transition-colors hover:border-[#F8F7F4] hover:bg-[#1E1E24]"
              >
                <div>
                  <div className="font-mono text-xs font-bold text-[#F8F7F4]">
                    Solved 10 Practice MCQs / PYQs
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
                    Advances MCQ daily quest
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums text-[#FF6B3D]">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  +{Math.round(50 * multiplier)} XP
                </span>
              </button>
            </div>
          </section>

          {/* Offline Study Session Logger */}
          <section className="ed-card p-7">
            <h2 className="ed-label">Log Offline Study Session</h2>
            <p className="mt-1.5 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
              Studied from a textbook or coaching class away from screen? Bank your minutes here.
            </p>

            <form onSubmit={handleManualLog} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label htmlFor="offline-minutes" className="ed-label block">
                    Minutes
                  </label>
                  <input
                    id="offline-minutes"
                    type="number"
                    min={5}
                    max={360}
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(e.target.value)}
                    className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-sm font-bold tabular-nums text-[#111113] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                  />
                </div>
                <div className="col-span-2">
                  <label htmlFor="offline-summary" className="ed-label block">
                    What did you cover?
                  </label>
                  <input
                    id="offline-summary"
                    type="text"
                    value={manualSummary}
                    onChange={(e) => setManualSummary(e.target.value)}
                    placeholder="e.g., Organic GOC notes + 30 PYQs"
                    className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                  />
                </div>
              </div>

              {manualError && (
                <p role="alert" className="font-mono text-xs font-bold text-[#FF3E00]">
                  {manualError}
                </p>
              )}

              <button
                type="submit"
                className="ed-btn-primary w-full px-4 py-3 text-xs"
              >
                Bank Study Minutes &amp; Claim XP
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
