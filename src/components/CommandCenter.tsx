import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Play,
  Zap,
} from 'lucide-react';
import type { AppState, NavTab, Subject } from '../types/neet';
import { PWAInstallButton } from './PWAInstallButton';
import {
  calculateNeetCountdown,
  calculateSubjectReadiness,
  computeMockStats,
  getComboLabel,
  getComboMultiplier,
  getRankInfo,
} from '../utils/gamification';

interface CommandCenterProps {
  state: AppState;
  onNavigate: (tab: NavTab) => void;
  onClaimQuest: (questId: string) => void;
  onQuickMicroWin: (
    type: 'ncert' | 'mcq' | 'lecture' | 'notes',
    subject: Subject
  ) => void;
  onUpdateTargetScore: (newTarget: number) => void;
}

const SUBJECTS: Subject[] = ['Biology', 'Chemistry', 'Physics'];

export function CommandCenter({
  state,
  onNavigate,
  onClaimQuest,
  onQuickMicroWin,
  onUpdateTargetScore,
}: CommandCenterProps) {
  const [quickSubject, setQuickSubject] = useState<Subject>('Biology');
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(String(state.targetScore));

  const rank = getRankInfo(state.totalXp);
  const multiplier = getComboMultiplier(state.comboCount);
  const comboLabel = getComboLabel(state.comboCount);
  const mockStats = computeMockStats(state.mocks);

  const daysToNeet = calculateNeetCountdown(state.examDate).daysLeft;

  const maxWeeklyMinutes = Math.max(
    state.dailyMinutesGoal,
    ...state.weeklyLog.map((d) => d.minutes)
  );

  const handleSaveTarget = () => {
    const parsed = Number(targetInput);
    if (!Number.isNaN(parsed) && parsed >= 300 && parsed <= 720) {
      onUpdateTargetScore(Math.round(parsed));
    } else {
      setTargetInput(String(state.targetScore));
    }
    setEditingTarget(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-7">
      {/* Row 1, Span 2: CURRENT FOCUS — Rank Hero + Instant Check-in */}
      <section className="ed-card flex flex-col justify-between p-7 lg:col-span-2">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="ed-label">Current Focus</span>
            <span className="font-mono text-xs font-bold tabular-nums text-[#5C5C63] dark:text-zinc-400">
              Lv.{rank.level} · {multiplier}x {comboLabel} · {daysToNeet}d to NEET
            </span>
          </div>

          <h1 className="mt-3 font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.04em] text-[#111113] uppercase sm:text-5xl dark:text-[#F8F7F4] [text-wrap:balance]">
            {rank.rankTitle}
          </h1>

          <p className="mt-4 max-w-2xl text-xs leading-relaxed text-[#45454C] sm:text-sm dark:text-zinc-300">
            Stack small wins across NCERT, lectures, practice questions, and mocks to fuel your
            daily study momentum.
          </p>

          {/* Hairline Architectural XP Bar */}
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-4 font-mono text-xs">
              <span className="font-bold uppercase tracking-[0.06em] text-[#111113] dark:text-[#F8F7F4]">
                Next: {rank.nextRankTitle ?? 'Peak Tier Reached'}
              </span>
              <span className="tabular-nums text-[#5C5C63] dark:text-zinc-400">
                {rank.currentLevelXp} / {rank.xpForNextLevel} XP ({rank.progressPercent}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={rank.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Rank level XP progress"
              className="ed-track mt-2 h-2.5 w-full overflow-hidden"
            >
              <div
                className="h-full bg-[#FF3E00] transition-all duration-300 ease-out"
                style={{ width: `${rank.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Instant Study Check-in Strip + Primary CTA */}
        <div className="mt-7 border-t border-[#111113]/20 pt-5 dark:border-zinc-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="ed-label">Instant Study Check-in</span>
            <div
              role="group"
              aria-label="Quick log subject"
              className="inline-flex border-[1.5px] border-[#111113] dark:border-zinc-600"
            >
              {SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setQuickSubject(subj)}
                  className={`px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                    quickSubject === subj
                      ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#F8F7F4] dark:text-[#111113]'
                      : 'text-[#45454C] hover:text-[#111113] dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onQuickMicroWin('ncert', quickSubject)}
              className="ed-btn flex flex-col items-start px-3 py-2.5 text-left"
            >
              <span className="text-[11px] leading-tight">+1 NCERT Page</span>
              <span className="mt-1 text-[11px] tabular-nums text-[#FF3E00]">
                +{Math.round(15 * multiplier)} XP
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickMicroWin('mcq', quickSubject)}
              className="ed-btn flex flex-col items-start px-3 py-2.5 text-left"
            >
              <span className="text-[11px] leading-tight">+5 Practice MCQs</span>
              <span className="mt-1 text-[11px] tabular-nums text-[#FF3E00]">
                +{Math.round(25 * multiplier)} XP
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickMicroWin('notes', quickSubject)}
              className="ed-btn flex flex-col items-start px-3 py-2.5 text-left"
            >
              <span className="text-[11px] leading-tight">+1 Notes Sheet</span>
              <span className="mt-1 text-[11px] tabular-nums text-[#FF3E00]">
                +{Math.round(30 * multiplier)} XP
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickMicroWin('lecture', quickSubject)}
              className="ed-btn flex flex-col items-start px-3 py-2.5 text-left"
            >
              <span className="text-[11px] leading-tight">+1 Lecture Done</span>
              <span className="mt-1 text-[11px] tabular-nums text-[#FF3E00]">
                +{Math.round(55 * multiplier)} XP
              </span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('focus')}
              className="ed-btn-primary inline-flex items-center gap-2 px-5 py-3 text-xs whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Start Focus Sprint
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mocks')}
              className="ed-btn inline-flex items-center gap-1.5 px-4 py-3 text-xs whitespace-nowrap shrink-0"
            >
              Practice MCQs
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <div className="lg:hidden">
              <PWAInstallButton variant="inline" />
            </div>
          </div>
        </div>
      </section>

      {/* Row 1, Span 1: STREAK & DAILY SNAPSHOT */}
      <section className="ed-card flex flex-col justify-between p-7">
        <div>
          <div className="ed-label">Streak</div>
          <div className="ed-big-stat mt-4 text-[4.25rem] text-[#111113] dark:text-[#F8F7F4]">
            {state.streakDays}
          </div>
          <div className="mt-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#111113] dark:text-zinc-200">
            Days Active
          </div>
        </div>

        <div className="mt-8 space-y-3 border-t border-[#111113]/20 pt-5 font-mono text-xs dark:border-zinc-700">
          <div className="flex items-baseline justify-between">
            <span className="text-[#5C5C63] uppercase dark:text-zinc-400">Focus Today</span>
            <span className="font-bold tabular-nums">
              {state.todayMinutes} / {state.dailyMinutesGoal}m
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[#5C5C63] uppercase dark:text-zinc-400">MCQs Solved</span>
            <span className="font-bold tabular-nums">
              {state.todayMcqs} / {state.dailyMcqGoal}
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[#5C5C63] uppercase dark:text-zinc-400">NCERT &amp; Lectures</span>
            <span className="font-bold tabular-nums">
              {state.todayNcertPages}p · {state.todayLectures} lec
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[#5C5C63] uppercase dark:text-zinc-400">Pulse Coins</span>
            <span className="font-bold tabular-nums text-[#FF3E00] dark:text-[#FF551F]">
              {state.coins} Coins
            </span>
          </div>
        </div>
      </section>

      {/* Row 2: Three Equal PCB Syllabus Mastery Big-Stat Cards */}
      {SUBJECTS.map((subj) => {
        const readiness = calculateSubjectReadiness(state.chapters, subj);
        const subjectChapters = state.chapters.filter((c) => c.subject === subj);
        const totalReads = subjectChapters.reduce((acc, c) => acc + c.ncertReads, 0);
        const totalMcqs = subjectChapters.reduce((acc, c) => acc + c.mcqsSolved, 0);

        return (
          <section key={subj} className="ed-card flex flex-col justify-between p-7">
            <div>
              <div className="flex items-center justify-between">
                <span className="ed-label">{subj}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('syllabus')}
                  aria-label={`Open ${subj} syllabus tracker`}
                  className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#5C5C63] underline-offset-4 hover:text-[#FF3E00] hover:underline dark:text-zinc-400"
                >
                  Track
                </button>
              </div>
              <div className="ed-big-stat mt-4 text-[3.75rem] text-[#111113] dark:text-[#F8F7F4]">
                {readiness}%
              </div>
              <div className="mt-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#111113] dark:text-zinc-200">
                Syllabus Mastery
              </div>
            </div>

            <div className="mt-6">
              <div className="ed-track h-2 w-full overflow-hidden">
                <div
                  className="h-full bg-[#111113] transition-all duration-300 dark:bg-[#F8F7F4]"
                  style={{ width: `${readiness}%` }}
                />
              </div>
              <div className="mt-2.5 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
                {subjectChapters.length} chapters · {totalReads} NCERT · {totalMcqs} MCQs
              </div>
            </div>
          </section>
        );
      })}

      {/* Row 3, Span 2: Inverted Ink TODAY'S TASKS (Daily Quests) */}
      <section className="ed-card-inverted flex flex-col justify-between p-7 lg:col-span-2">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#A1A1AA]">
              Today&apos;s Tasks
            </h2>
            <span className="font-mono text-xs font-bold tabular-nums text-[#F8F7F4]/80">
              {state.quests.filter((q) => q.claimed).length} / {state.quests.length} Claimed
            </span>
          </div>

          <ul className="mt-4 divide-y divide-[#2E2E34]">
            {state.quests.map((quest) => {
              const ready = quest.progress >= quest.target && !quest.claimed;
              return (
                <li
                  key={quest.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-mono text-base font-bold text-[#F8F7F4]">
                        • {quest.title} ({quest.progress}/{quest.target} {quest.unit})
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-xs text-[#A1A1AA]">
                      {quest.description} ·{' '}
                      <span className="font-bold text-[#FF6B3D]">
                        +{quest.xpReward} XP · +{quest.coinReward} Coins
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {quest.claimed ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#4ADE80]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Claimed
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(quest.id)}
                        className="ed-btn-accent inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0"
                      >
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        Claim Reward
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(quest.metric === 'mcqs' ? 'mocks' : 'focus')
                        }
                        className="border border-[#52525B] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#F8F7F4] transition-colors hover:border-[#F8F7F4] hover:bg-[#F8F7F4] hover:text-[#111113] whitespace-nowrap shrink-0"
                      >
                        Work on Quest
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Row 3, Span 1: MOCK SCORE + Inline Target Score Editor */}
      <section className="ed-card flex flex-col justify-between p-7">
        <div>
          <div className="flex items-center justify-between">
            <span className="ed-label">Mock Score</span>
            <button
              type="button"
              onClick={() => onNavigate('mocks')}
              className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#5C5C63] underline-offset-4 hover:text-[#FF3E00] hover:underline dark:text-zinc-400"
            >
              Open Lab
            </button>
          </div>

          <div className="ed-big-stat mt-4 text-[4.25rem] text-[#111113] dark:text-[#F8F7F4]">
            {mockStats.latestScore ?? '—'}
          </div>

          <div className="mt-2 font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#FF3E00] dark:text-[#FF551F]">
            {mockStats.deltaFromPrevious !== null
              ? `${mockStats.deltaFromPrevious >= 0 ? '+' : ''}${mockStats.deltaFromPrevious} Marks vs Prev`
              : 'Log 2 mocks for trend'}
          </div>
        </div>

        <div className="mt-8 border-t border-[#111113]/20 pt-5 dark:border-zinc-700">
          <div className="flex items-center justify-between">
            <span className="ed-label">Target Score</span>
            {!editingTarget && (
              <button
                type="button"
                onClick={() => {
                  setTargetInput(String(state.targetScore));
                  setEditingTarget(true);
                }}
                className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF3E00] underline-offset-4 hover:underline"
              >
                Edit goal
              </button>
            )}
          </div>

          {editingTarget ? (
            <div className="mt-2 flex items-center gap-2">
              <label htmlFor="target-score-input" className="sr-only">
                Target NEET score out of 720
              </label>
              <input
                id="target-score-input"
                type="number"
                min={300}
                max={720}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-24 border-[1.5px] border-[#111113] bg-transparent px-2.5 py-1 font-mono text-base font-bold tabular-nums text-[#111113] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-500 dark:text-[#F8F7F4]"
              />
              <button
                type="button"
                onClick={handleSaveTarget}
                className="ed-btn-primary px-3 py-1.5 text-xs"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#111113] dark:text-[#F8F7F4]">
              {state.targetScore}{' '}
              <span className="font-mono text-xs font-normal text-[#5C5C63] dark:text-zinc-400">
                / 720
              </span>
            </div>
          )}

          <p className="mt-2 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
            {mockStats.bestScore !== null
              ? `Best: ${mockStats.bestScore}/720 · ${Math.max(0, state.targetScore - mockStats.bestScore)} marks to target`
              : 'Log your first mock test to track distance to target.'}
          </p>
        </div>
      </section>

      {/* Row 4, Span 2: 7-DAY STUDY RHYTHM */}
      <section className="ed-card p-7 lg:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="ed-label">7-Day Study Rhythm</h2>
            <p className="mt-1 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
              Daily focused minutes and practice question volume
            </p>
          </div>
          <span className="font-mono text-xs font-bold uppercase tabular-nums text-[#111113] dark:text-zinc-200">
            Goal: {state.dailyMinutesGoal}m / day
          </span>
        </div>

        <div className="mt-6 grid grid-cols-7 items-end gap-3 pt-2">
          {state.weeklyLog.map((day) => {
            const heightPct =
              day.minutes === 0
                ? 0
                : Math.max(8, Math.round((day.minutes / maxWeeklyMinutes) * 100));
            const isToday = day.dateLabel === 'Today';
            return (
              <div key={day.dateLabel} className="flex flex-col items-center gap-2">
                <span className="font-mono text-[11px] font-bold tabular-nums text-[#5C5C63] dark:text-zinc-400">
                  {day.minutes}m
                </span>
                <div className="ed-track flex h-32 w-full items-end p-1">
                  <div
                    className={`w-full transition-all duration-300 ${
                      isToday
                        ? 'bg-[#FF3E00]'
                        : 'bg-[#111113] dark:bg-zinc-400'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${day.dateLabel}: ${day.minutes} mins, ${day.mcqs} MCQs`}
                  />
                </div>
                <span
                  className={`font-mono text-[11px] uppercase ${
                    isToday
                      ? 'font-bold text-[#FF3E00]'
                      : 'text-[#5C5C63] dark:text-zinc-400'
                  }`}
                >
                  {day.dateLabel}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 4, Span 1: RECENT STUDY WINS */}
      <section className="ed-card flex flex-col justify-between p-7">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="ed-label">Recent Study Wins</h2>
            <button
              type="button"
              onClick={() => onNavigate('rewards')}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF3E00] underline-offset-4 hover:underline"
            >
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              Spend Coins
            </button>
          </div>

          {state.activities.length === 0 ? (
            <div className="py-10 text-center">
              <BookOpen className="mx-auto h-5 w-5 text-[#5C5C63]" aria-hidden="true" />
              <p className="mt-2 font-mono text-xs font-bold">No study wins logged yet</p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#111113]/15 dark:divide-zinc-800">
              {state.activities.slice(0, 4).map((act) => (
                <div key={act.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
                    <span className="truncate">
                      {act.subject} · {act.timestamp}
                    </span>
                    <span className="font-bold tabular-nums text-[#FF3E00] shrink-0">
                      +{act.xpEarned} XP
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-[#111113] dark:text-zinc-200">
                    {act.summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
