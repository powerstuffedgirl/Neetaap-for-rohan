import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Coins,
  Flame,
  Gift,
  LayoutDashboard,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CommandCenter } from './components/CommandCenter';
import { DopamineOverlay } from './components/DopamineOverlay';
import { FocusArena } from './components/FocusArena';
import { NeetCountdownBar } from './components/NeetCountdownBar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { QuestionMockLab } from './components/QuestionMockLab';
import { ResetDataModal } from './components/ResetDataModal';
import { RewardsVault } from './components/RewardsVault';
import { SyllabusTracker } from './components/SyllabusTracker';
import { INITIAL_STATE } from './data/seedData';
import type {
  AppState,
  DopamineBurst,
  MockTestEntry,
  NavTab,
  QuestMetric,
  RewardItem,
  StudyMode,
  Subject,
  SyllabusChapter,
} from './types/neet';
import {
  advanceQuests,
  calculateMockTotals,
  claimQuestReward,
  computeMockStats,
  computeXpReward,
  createZeroedState,
  getRankInfo,
  NEET_EXAM_DATE_ISO,
} from './utils/gamification';
import { playLevelUpFanfare, playMicroHit, playQuestComplete } from './utils/sound';

const STORAGE_KEY = 'pulseneet_state_v1';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] =
  [
    { id: 'overview', label: 'Command Center', shortLabel: 'Home', icon: LayoutDashboard },
    { id: 'focus', label: 'Focus Arena', shortLabel: 'Focus', icon: Timer },
    { id: 'mocks', label: 'Question & Mock Lab', shortLabel: 'Mocks', icon: ClipboardList },
    { id: 'syllabus', label: 'NCERT & Lectures', shortLabel: 'Syllabus', icon: BookOpen },
    { id: 'rewards', label: 'Rewards Vault', shortLabel: 'Rewards', icon: Gift },
  ];

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      examDate: NEET_EXAM_DATE_ISO,
      quests: Array.isArray(parsed.quests) ? parsed.quests : INITIAL_STATE.quests,
      chapters: Array.isArray(parsed.chapters) ? parsed.chapters : INITIAL_STATE.chapters,
      mocks: Array.isArray(parsed.mocks) ? parsed.mocks : INITIAL_STATE.mocks,
      activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_STATE.activities,
      rewards: Array.isArray(parsed.rewards) ? parsed.rewards : INITIAL_STATE.rewards,
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : INITIAL_STATE.redemptions,
      weeklyLog: Array.isArray(parsed.weeklyLog) ? parsed.weeklyLog : INITIAL_STATE.weeklyLog,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function nowStamp(): string {
  const d = new Date();
  return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [bursts, setBursts] = useState<DopamineBurst[]>([]);
  const [celebrationSeed, setCelebrationSeed] = useState(0);
  const [levelUpBanner, setLevelUpBanner] = useState<{ level: number; rankTitle: string } | null>(
    null
  );
  const [showResetModal, setShowResetModal] = useState(false);
  const burstTimersRef = useRef<number[]>([]);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  useEffect(() => {
    return () => {
      burstTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const pushBurst = useCallback((burst: Omit<DopamineBurst, 'id'>, bigCelebration = false) => {
    const id = `burst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setBursts((prev) => [{ ...burst, id }, ...prev].slice(0, 2));
    if (bigCelebration) {
      setCelebrationSeed((s) => s + 1);
    }
    const timer = window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 2600);
    burstTimersRef.current.push(timer);
  }, []);

  const awardStudyProgress = useCallback(
    (params: {
      baseXp: number;
      label: string;
      subject: Subject;
      mode: StudyMode;
      summary: string;
      questMetric?: QuestMetric;
      questDelta?: number;
      minutesDelta?: number;
      mcqDelta?: number;
      ncertPagesDelta?: number;
      lecturesDelta?: number;
      bigCelebration?: boolean;
    }) => {
      setState((prev) => {
        const nextCombo = prev.comboCount + 1;
        const reward = computeXpReward(params.baseXp, nextCombo);
        const prevRank = getRankInfo(prev.totalXp);
        const nextTotalXp = prev.totalXp + reward.totalXp;
        const nextRank = getRankInfo(nextTotalXp);
        const leveledUp = nextRank.level > prevRank.level;

        const nextQuests =
          params.questMetric && params.questDelta
            ? advanceQuests(prev.quests, params.questMetric, params.questDelta)
            : prev.quests;

        const nextWeekly = prev.weeklyLog.map((d) =>
          d.dateLabel === 'Today'
            ? {
                ...d,
                minutes: d.minutes + (params.minutesDelta ?? 0),
                mcqs: d.mcqs + (params.mcqDelta ?? 0),
              }
            : d
        );

        const nextActivity = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: nowStamp(),
          subject: params.subject,
          mode: params.mode,
          summary: params.summary,
          xpEarned: reward.totalXp,
          coinsEarned: reward.coins,
          comboMultiplier: reward.multiplier,
        };

        if (leveledUp) {
          playLevelUpFanfare(prev.soundEnabled);
          setLevelUpBanner({ level: nextRank.level, rankTitle: nextRank.rankTitle });
          pushBurst(
            {
              label: `Level Up: ${nextRank.rankTitle}!`,
              xp: reward.totalXp,
              coins: reward.coins + 40,
              multiplier: reward.multiplier,
            },
            true
          );
        } else {
          if (params.bigCelebration) {
            playQuestComplete(prev.soundEnabled);
          } else {
            playMicroHit(prev.soundEnabled, nextCombo);
          }
          pushBurst(
            {
              label: params.label,
              xp: reward.totalXp,
              coins: reward.coins,
              multiplier: reward.multiplier,
            },
            Boolean(params.bigCelebration)
          );
        }

        return {
          ...prev,
          totalXp: nextTotalXp,
          coins: prev.coins + reward.coins + (leveledUp ? 40 : 0),
          comboCount: nextCombo,
          todayMinutes: prev.todayMinutes + (params.minutesDelta ?? 0),
          todayMcqs: prev.todayMcqs + (params.mcqDelta ?? 0),
          todayNcertPages: prev.todayNcertPages + (params.ncertPagesDelta ?? 0),
          todayLectures: prev.todayLectures + (params.lecturesDelta ?? 0),
          quests: nextQuests,
          weeklyLog: nextWeekly,
          activities: [nextActivity, ...prev.activities].slice(0, 30),
        };
      });
    },
    [pushBurst]
  );

  const handleQuickMicroWin = useCallback(
    (type: 'ncert' | 'mcq' | 'lecture' | 'notes' | 'mcq10', subject: Subject) => {
      if (type === 'ncert') {
        awardStudyProgress({
          baseXp: 15,
          label: `NCERT Page Logged (${subject})`,
          subject,
          mode: 'Reading NCERT',
          summary: `Read & annotated 1 NCERT page in ${subject}`,
          questMetric: 'ncertPages',
          questDelta: 1,
          ncertPagesDelta: 1,
        });
      } else if (type === 'mcq') {
        awardStudyProgress({
          baseXp: 25,
          label: `+5 MCQs Solved (${subject})`,
          subject,
          mode: 'Solving MCQs',
          summary: `Completed a 5-question practice set in ${subject}`,
          questMetric: 'mcqs',
          questDelta: 5,
          mcqDelta: 5,
        });
      } else if (type === 'mcq10') {
        awardStudyProgress({
          baseXp: 50,
          label: `+10 MCQs Solved (${subject})`,
          subject,
          mode: 'Solving MCQs',
          summary: `Completed a 10-question practice set in ${subject}`,
          questMetric: 'mcqs',
          questDelta: 10,
          mcqDelta: 10,
          bigCelebration: true,
        });
      } else if (type === 'notes') {
        awardStudyProgress({
          baseXp: 30,
          label: `Notes Revised (${subject})`,
          subject,
          mode: 'Revising Notes',
          summary: `Revised 1 short-notes / formula sheet in ${subject}`,
          questMetric: 'notes',
          questDelta: 1,
        });
      } else if (type === 'lecture') {
        awardStudyProgress({
          baseXp: 55,
          label: `Lecture Completed (${subject})`,
          subject,
          mode: 'Watching Lecture',
          summary: `Finished 1 full lecture with active notes in ${subject}`,
          questMetric: 'lectures',
          questDelta: 1,
          lecturesDelta: 1,
          bigCelebration: true,
        });
      }
    },
    [awardStudyProgress]
  );

  const handleCompleteSprint = useCallback(
    (payload: { subject: Subject; mode: StudyMode; minutes: number; note: string }) => {
      const baseXp = Math.max(30, payload.minutes * 3);
      awardStudyProgress({
        baseXp,
        label: `Sprint Complete (${payload.minutes}m)`,
        subject: payload.subject,
        mode: payload.mode,
        summary: payload.note,
        questMetric: 'focusMinutes',
        questDelta: payload.minutes,
        minutesDelta: payload.minutes,
        bigCelebration: true,
      });
    },
    [awardStudyProgress]
  );

  const handleClaimQuest = useCallback(
    (questId: string) => {
      setState((prev) => {
        const result = claimQuestReward(prev.quests, questId);
        if (!result) return prev;

        const prevRank = getRankInfo(prev.totalXp);
        const nextTotalXp = prev.totalXp + result.xpEarned;
        const nextRank = getRankInfo(nextTotalXp);
        const leveledUp = nextRank.level > prevRank.level;

        if (leveledUp) {
          playLevelUpFanfare(prev.soundEnabled);
          setLevelUpBanner({ level: nextRank.level, rankTitle: nextRank.rankTitle });
        } else {
          playQuestComplete(prev.soundEnabled);
        }

        pushBurst(
          {
            label: `Quest Claimed: ${result.title}`,
            xp: result.xpEarned,
            coins: result.coinsEarned,
            multiplier: 1,
          },
          true
        );

        return {
          ...prev,
          totalXp: nextTotalXp,
          coins: prev.coins + result.coinsEarned + (leveledUp ? 40 : 0),
          quests: result.quests,
        };
      });
    },
    [pushBurst]
  );

  const handleAddMock = useCallback(
    (mockData: Omit<MockTestEntry, 'id'>) => {
      const newMock: MockTestEntry = {
        ...mockData,
        id: `mock-${Date.now()}`,
      };
      const prevStats = computeMockStats(state.mocks);
      const totals = calculateMockTotals(newMock);
      const isPersonalBest =
        prevStats.bestScore !== null && totals.totalScore > prevStats.bestScore;

      setState((prev) => ({
        ...prev,
        mocks: [newMock, ...prev.mocks],
      }));

      awardStudyProgress({
        baseXp: isPersonalBest ? 350 : 250,
        label: isPersonalBest
          ? `New Personal Best: ${totals.totalScore}/720!`
          : `Mock Logged: ${totals.totalScore}/720`,
        subject: 'Biology',
        mode: 'Mock Analysis',
        summary: `Logged ${newMock.title} (${totals.totalScore}/${totals.maxScore}, ${totals.accuracy}% accuracy)`,
        questMetric: 'mcqs',
        questDelta: 30,
        mcqDelta: 30,
        bigCelebration: true,
      });
    },
    [state.mocks, awardStudyProgress]
  );

  const handleDeleteMock = useCallback((mockId: string) => {
    setState((prev) => ({
      ...prev,
      mocks: prev.mocks.filter((m) => m.id !== mockId),
    }));
  }, []);

  const handlePracticeCorrect = useCallback(
    (subject: Subject, summary: string) => {
      awardStudyProgress({
        baseXp: 20,
        label: '+4 Correct Answer!',
        subject,
        mode: 'Solving MCQs',
        summary,
        questMetric: 'mcqs',
        questDelta: 1,
        mcqDelta: 1,
      });
    },
    [awardStudyProgress]
  );

  const handleBankRapidSession = useCallback(
    (payload: { subject: Subject; correct: number; wrong: number; skipped: number }) => {
      const attempted = payload.correct + payload.wrong;
      const neetScore = payload.correct * 4 - payload.wrong;
      const baseXp = Math.max(20, payload.correct * 6 + payload.wrong * 2);
      awardStudyProgress({
        baseXp,
        label: `Banked ${attempted} Book MCQs`,
        subject: payload.subject,
        mode: 'Solving MCQs',
        summary: `Solved ${attempted} book MCQs in ${payload.subject} (Score ${neetScore}, ${payload.correct} right / ${payload.wrong} wrong)`,
        questMetric: 'mcqs',
        questDelta: attempted,
        mcqDelta: attempted,
        bigCelebration: attempted >= 10,
      });
    },
    [awardStudyProgress]
  );

  const handleIncrementChapter = useCallback(
    (
      chapterId: string,
      field: 'lecturesDone' | 'ncertReads' | 'notesRevisions' | 'mcqsSolved',
      delta: number
    ) => {
      const target = state.chapters.find((c) => c.id === chapterId);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        chapters: prev.chapters.map((ch) => {
          if (ch.id !== chapterId) return ch;
          const nextValue =
            field === 'lecturesDone'
              ? Math.min(ch.lecturesTotal + 5, ch.lecturesDone + delta)
              : ch[field] + delta;
          return {
            ...ch,
            [field]: nextValue,
            lastStudied: 'Today',
          };
        }),
      }));

      if (field === 'lecturesDone') {
        awardStudyProgress({
          baseXp: 50,
          label: `Lecture Done · ${target.name}`,
          subject: target.subject,
          mode: 'Watching Lecture',
          summary: `Completed lecture #${target.lecturesDone + 1} for ${target.name}`,
          questMetric: 'lectures',
          questDelta: 1,
          lecturesDelta: 1,
        });
      } else if (field === 'ncertReads') {
        awardStudyProgress({
          baseXp: 45,
          label: `NCERT Pass #${target.ncertReads + 1}`,
          subject: target.subject,
          mode: 'Reading NCERT',
          summary: `Completed NCERT reading pass #${target.ncertReads + 1} for ${target.name}`,
          questMetric: 'ncertPages',
          questDelta: 3,
          ncertPagesDelta: 3,
        });
      } else if (field === 'notesRevisions') {
        awardStudyProgress({
          baseXp: 35,
          label: `Notes Revised · ${target.name}`,
          subject: target.subject,
          mode: 'Revising Notes',
          summary: `Completed notes revision #${target.notesRevisions + 1} for ${target.name}`,
          questMetric: 'notes',
          questDelta: 1,
        });
      } else if (field === 'mcqsSolved') {
        awardStudyProgress({
          baseXp: 45,
          label: `+${delta} Chapter MCQs`,
          subject: target.subject,
          mode: 'Solving MCQs',
          summary: `Solved ${delta} practice MCQs on ${target.name}`,
          questMetric: 'mcqs',
          questDelta: delta,
          mcqDelta: delta,
        });
      }
    },
    [state.chapters, awardStudyProgress]
  );

  const handleAddChapter = useCallback((chapterData: Omit<SyllabusChapter, 'id' | 'lastStudied'>) => {
    const newCh: SyllabusChapter = {
      ...chapterData,
      id: `ch-${Date.now()}`,
      lastStudied: 'Added today',
    };
    setState((prev) => ({
      ...prev,
      chapters: [newCh, ...prev.chapters],
    }));
  }, []);

  const handleRedeemReward = useCallback(
    (rewardId: string) => {
      setState((prev) => {
        const reward = prev.rewards.find((r) => r.id === rewardId);
        if (!reward || prev.coins < reward.costCoins) return prev;

        playQuestComplete(prev.soundEnabled);
        pushBurst(
          {
            label: `Unlocked: ${reward.title}`,
            subtitle: `Redeemed for ${reward.costCoins} Coins · Enjoy your break`,
            xp: 0,
            coins: 0,
            multiplier: 1,
          },
          true
        );

        return {
          ...prev,
          coins: prev.coins - reward.costCoins,
          redemptions: [
            {
              id: `red-${Date.now()}`,
              rewardTitle: reward.title,
              costCoins: reward.costCoins,
              redeemedAt: nowStamp(),
            },
            ...prev.redemptions,
          ],
        };
      });
    },
    [pushBurst]
  );

  const handleAddReward = useCallback((item: Omit<RewardItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      rewards: [{ ...item, id: `rew-${Date.now()}` }, ...prev.rewards],
    }));
  }, []);

  const handleDeleteReward = useCallback((rewardId: string) => {
    setState((prev) => ({
      ...prev,
      rewards: prev.rewards.filter((r) => r.id !== rewardId),
    }));
  }, []);

  const handleConfirmReset = useCallback(() => {
    setState((prev) => createZeroedState(prev));
    setLevelUpBanner(null);
    setShowResetModal(false);
    pushBurst({
      label: 'All Data Reset to 0',
      subtitle: 'Fresh start ready for NEET 2027',
      xp: 0,
      coins: 0,
      multiplier: 1,
    });
  }, [pushBurst]);

  const rank = getRankInfo(state.totalXp);
  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#111113] dark:bg-[#111113] dark:text-[#F8F7F4]">
      <DopamineOverlay
        bursts={bursts}
        celebrationSeed={celebrationSeed}
        levelUpBanner={levelUpBanner}
        onDismissLevelUp={() => setLevelUpBanner(null)}
      />
      <ResetDataModal
        open={showResetModal}
        onCancel={() => setShowResetModal(false)}
        onConfirm={handleConfirmReset}
      />
      <OfflineIndicator />

      <div className="flex min-h-screen">
        {/* Desktop Sidebar — Variation 1 Architectural 280px Rail */}
        <aside className="hidden w-[280px] shrink-0 flex-col justify-between border-r-2 border-[#111113] bg-[#F8F7F4] p-8 lg:sticky lg:top-0 lg:flex lg:h-screen dark:border-[#35353C] dark:bg-[#111113]">
          <div className="flex flex-col gap-10">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              aria-label="PulseNEET"
              className="text-left font-display text-[2.5rem] leading-[0.88] font-extrabold tracking-[-0.06em] text-[#111113] uppercase transition-colors hover:text-[#FF3E00] dark:text-[#F8F7F4] dark:hover:text-[#FF551F]"
            >
              PULSE
              <br />
              NEET
            </button>

            <nav aria-label="Main navigation" className="flex flex-col gap-4">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex items-center justify-between py-1 text-left font-mono text-xs font-bold uppercase tracking-[0.15em] transition-opacity whitespace-nowrap ${
                      active
                        ? 'text-[#FF3E00] opacity-100 dark:text-[#FF551F]'
                        : 'text-[#111113] opacity-60 hover:opacity-100 dark:text-[#F8F7F4]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-4 bg-[#FF3E00] dark:bg-[#FF551F]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer: Install App, Reset & Live Aspirant Session Summary */}
          <div className="flex flex-col gap-3">
            <PWAInstallButton variant="sidebar" />
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="ed-btn flex w-full items-center justify-center gap-2 px-3 py-2 text-[11px] text-[#5C5C63] hover:border-[#FF3E00] hover:text-[#FF3E00] dark:text-zinc-400 dark:hover:text-[#FF551F] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Reset Data to 0</span>
            </button>
            <div className="mt-1 border-t-[1.5px] border-[#111113] pt-5 dark:border-[#35353C]">
              <div className="ed-label">User Session</div>
            <div className="mt-1.5 flex items-baseline justify-between font-mono text-xs font-bold uppercase">
              <span>Lv.{rank.level}</span>
              <span
                data-testid="sidebar-total-xp"
                className="tabular-nums text-[#FF3E00] dark:text-[#FF551F]"
              >
                XP: {state.totalXp}
              </span>
            </div>
            <div className="mt-1 font-display text-sm font-extrabold uppercase tracking-tight text-[#111113] dark:text-[#F8F7F4]">
              {rank.rankTitle}
            </div>
            <div className="ed-track mt-3 h-2 w-full overflow-hidden">
              <div
                className="h-full bg-[#111113] transition-all duration-300 dark:bg-[#FF551F]"
                style={{ width: `${rank.progressPercent}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[11px] font-bold uppercase text-[#5C5C63] dark:text-zinc-400">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Flame className="h-3.5 w-3.5 text-[#FF3E00]" aria-hidden="true" />
                {state.streakDays}D Streak
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Coins className="h-3.5 w-3.5 text-[#111113] dark:text-[#F8F7F4]" aria-hidden="true" />
                {state.coins}
              </span>
            </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          {/* Sticky Top Stack: NEET Countdown Bar + Editorial Top Bar */}
          <div className="sticky top-0 z-30">
            <NeetCountdownBar examDate={state.examDate} />
            <header className="flex items-center justify-between gap-2 border-b-2 border-[#111113] bg-[#F8F7F4] px-3 py-2.5 sm:px-6 lg:px-10 lg:py-4 dark:border-[#35353C] dark:bg-[#111113]">
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-display text-sm leading-[0.88] font-extrabold tracking-[-0.06em] text-[#111113] uppercase lg:hidden dark:text-[#F8F7F4] shrink-0">
                  PULSE
                  <br />
                  NEET
                </span>
                <div className="hidden lg:block">
                  <div className="ed-label">NEET UG Dashboard</div>
                  <div className="mt-0.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#111113] dark:text-[#F8F7F4]">
                    {currentNav.label}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-3.5 shrink-0">
                <div className="hidden text-right md:block">
                  <div className="ed-label">Target Score</div>
                  <div className="font-mono text-sm font-bold tabular-nums text-[#111113] dark:text-[#F8F7F4]">
                    {state.targetScore} / 720
                  </div>
                </div>

                <span
                  data-testid="topbar-xp"
                  className="hidden border-l border-[#111113]/25 pl-4 font-mono text-xs font-bold tabular-nums text-[#45454C] sm:inline dark:border-zinc-700 dark:text-zinc-300"
                >
                  {state.totalXp} XP · {state.coins} Coins
                </span>

                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  aria-label="Reset all data to zero"
                  title="Reset all data to 0"
                  className="ed-btn p-1.5 text-[#5C5C63] hover:border-[#FF3E00] hover:text-[#FF3E00] lg:hidden dark:text-zinc-300"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
                  }
                  aria-label={state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  className="ed-btn p-1.5 sm:p-2 text-[#111113] dark:text-[#F8F7F4]"
                >
                  {state.soundEnabled ? (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
                  aria-label={state.darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="ed-btn p-1.5 sm:p-2 text-[#111113] dark:text-[#F8F7F4]"
                >
                  {state.darkMode ? (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('focus')}
                  className="ed-btn-primary inline-flex items-center gap-1.5 px-2.5 py-2 text-[10px] sm:px-4 sm:text-xs whitespace-nowrap shrink-0"
                >
                  <Play className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current" aria-hidden="true" />
                  Start Sprint
                </button>
              </div>
            </header>
          </div>

          <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {activeTab === 'overview' && (
              <CommandCenter
                state={state}
                onNavigate={setActiveTab}
                onClaimQuest={handleClaimQuest}
                onQuickMicroWin={handleQuickMicroWin}
                onUpdateTargetScore={(newTarget) =>
                  setState((prev) => ({ ...prev, targetScore: newTarget }))
                }
              />
            )}

            {activeTab === 'focus' && (
              <FocusArena
                state={state}
                onCompleteSprint={handleCompleteSprint}
                onQuickMicroWin={handleQuickMicroWin}
                onResetCombo={() => setState((prev) => ({ ...prev, comboCount: 0 }))}
              />
            )}

            {activeTab === 'mocks' && (
              <QuestionMockLab
                state={state}
                onAddMock={handleAddMock}
                onDeleteMock={handleDeleteMock}
                onPracticeCorrect={handlePracticeCorrect}
                onBankRapidSession={handleBankRapidSession}
              />
            )}

            {activeTab === 'syllabus' && (
              <SyllabusTracker
                state={state}
                onIncrementChapter={handleIncrementChapter}
                onAddChapter={handleAddChapter}
              />
            )}

            {activeTab === 'rewards' && (
              <RewardsVault
                state={state}
                onRedeemReward={handleRedeemReward}
                onAddReward={handleAddReward}
                onDeleteReward={handleDeleteReward}
              />
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-5 border-t-2 border-[#111113] bg-[#F8F7F4] lg:hidden dark:border-[#35353C] dark:bg-[#111113]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] transition-colors ${
                active
                  ? 'bg-[#111113] text-[#F8F7F4] dark:bg-[#FF551F] dark:text-[#F8F7F4]'
                  : 'text-[#5C5C63] dark:text-zinc-400'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
