import type {
  AppState,
  DailyQuest,
  MockSubjectScore,
  MockTestEntry,
  QuestMetric,
  Subject,
  SyllabusChapter,
} from '../types/neet';

export interface RankTier {
  minLevel: number;
  title: string;
}

export const RANK_TIERS: RankTier[] = [
  { minLevel: 1, title: 'Pre-Med Cadet' },
  { minLevel: 3, title: 'NCERT Ranger' },
  { minLevel: 6, title: 'Lab Scholar' },
  { minLevel: 9, title: 'Anatomy Ace' },
  { minLevel: 13, title: 'Ward Resident' },
  { minLevel: 18, title: 'AIIMS Contender' },
  { minLevel: 24, title: 'AIR-1 Legend' },
];

export interface RankInfo {
  level: number;
  rankTitle: string;
  nextRankTitle: string | null;
  currentLevelXp: number;
  xpForNextLevel: number;
  progressPercent: number;
}

export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 250 + (safeLevel - 1) * 150;
}

export function getRankTitleForLevel(level: number): string {
  let title = RANK_TIERS[0].title;
  for (const tier of RANK_TIERS) {
    if (level >= tier.minLevel) {
      title = tier.title;
    }
  }
  return title;
}

export function getNextRankTitle(level: number): string | null {
  for (const tier of RANK_TIERS) {
    if (tier.minLevel > level) {
      return tier.title;
    }
  }
  return null;
}

export function getRankInfo(totalXp: number): RankInfo {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }

  const xpForNextLevel = xpRequiredForLevel(level);
  const progressPercent = Math.min(100, Math.round((remaining / xpForNextLevel) * 100));

  return {
    level,
    rankTitle: getRankTitleForLevel(level),
    nextRankTitle: getNextRankTitle(level),
    currentLevelXp: remaining,
    xpForNextLevel,
    progressPercent,
  };
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount >= 10) return 2.0;
  if (comboCount >= 6) return 1.5;
  if (comboCount >= 3) return 1.25;
  return 1.0;
}

export function getComboLabel(comboCount: number): string {
  if (comboCount >= 10) return 'Flow State';
  if (comboCount >= 6) return 'Locked In';
  if (comboCount >= 3) return 'Warming Up';
  return 'Steady Pace';
}

export interface XpRewardResult {
  totalXp: number;
  bonusXp: number;
  multiplier: number;
  coins: number;
}

export function computeXpReward(baseXp: number, comboCount: number): XpRewardResult {
  const safeBase = Math.max(0, Math.round(baseXp));
  const multiplier = getComboMultiplier(comboCount);
  const totalXp = Math.round(safeBase * multiplier);
  const bonusXp = totalXp - safeBase;
  const coins = Math.max(1, Math.round(totalXp / 3));

  return {
    totalXp,
    bonusXp,
    multiplier,
    coins,
  };
}

export interface NeetScoreBreakdown {
  score: number;
  maxScore: number;
  attempted: number;
  unattempted: number;
  accuracy: number;
}

export function calculateNeetScore(
  correct: number,
  wrong: number,
  totalQuestions: number
): NeetScoreBreakdown {
  const safeTotal = Math.max(1, Math.floor(totalQuestions));
  const safeCorrect = Math.max(0, Math.min(safeTotal, Math.floor(correct)));
  const safeWrong = Math.max(0, Math.min(safeTotal - safeCorrect, Math.floor(wrong)));
  const attempted = safeCorrect + safeWrong;
  const unattempted = safeTotal - attempted;
  const score = safeCorrect * 4 - safeWrong;
  const maxScore = safeTotal * 4;
  const accuracy = attempted === 0 ? 0 : Math.round((safeCorrect / attempted) * 100);

  return {
    score,
    maxScore,
    attempted,
    unattempted,
    accuracy,
  };
}

export function calculateMockTotals(mock: MockTestEntry): {
  totalScore: number;
  maxScore: number;
  accuracy: number;
  physicsScore: number;
  chemistryScore: number;
  biologyScore: number;
} {
  const phy = calculateNeetScore(mock.physics.correct, mock.physics.wrong, mock.physics.total);
  const chem = calculateNeetScore(mock.chemistry.correct, mock.chemistry.wrong, mock.chemistry.total);
  const bio = calculateNeetScore(mock.biology.correct, mock.biology.wrong, mock.biology.total);

  const totalCorrect = mock.physics.correct + mock.chemistry.correct + mock.biology.correct;
  const totalWrong = mock.physics.wrong + mock.chemistry.wrong + mock.biology.wrong;
  const totalQuestions = mock.physics.total + mock.chemistry.total + mock.biology.total;
  const combined = calculateNeetScore(totalCorrect, totalWrong, totalQuestions);

  return {
    totalScore: combined.score,
    maxScore: combined.maxScore,
    accuracy: combined.accuracy,
    physicsScore: phy.score,
    chemistryScore: chem.score,
    biologyScore: bio.score,
  };
}

export interface MockSummaryStats {
  count: number;
  latestScore: number | null;
  bestScore: number | null;
  averageScore: number | null;
  deltaFromPrevious: number | null;
  avgAccuracy: number | null;
}

export function computeMockStats(mocks: MockTestEntry[]): MockSummaryStats {
  if (mocks.length === 0) {
    return {
      count: 0,
      latestScore: null,
      bestScore: null,
      averageScore: null,
      deltaFromPrevious: null,
      avgAccuracy: null,
    };
  }

  const scored = mocks.map((m) => calculateMockTotals(m));
  const latestScore = scored[0].totalScore;
  const bestScore = Math.max(...scored.map((s) => s.totalScore));
  const averageScore = Math.round(
    scored.reduce((acc, s) => acc + s.totalScore, 0) / scored.length
  );
  const avgAccuracy = Math.round(
    scored.reduce((acc, s) => acc + s.accuracy, 0) / scored.length
  );
  const deltaFromPrevious =
    scored.length >= 2 ? scored[0].totalScore - scored[1].totalScore : null;

  return {
    count: mocks.length,
    latestScore,
    bestScore,
    averageScore,
    deltaFromPrevious,
    avgAccuracy,
  };
}

export function calculateChapterMastery(chapter: SyllabusChapter): number {
  const lectureRatio = Math.min(1, chapter.lecturesDone / Math.max(1, chapter.lecturesTotal));
  const ncertRatio = Math.min(1, chapter.ncertReads / 3);
  const notesRatio = Math.min(1, chapter.notesRevisions / 2);
  const mcqRatio = Math.min(1, chapter.mcqsSolved / Math.max(1, chapter.mcqTarget));

  const weighted = lectureRatio * 25 + ncertRatio * 30 + notesRatio * 20 + mcqRatio * 25;
  return Math.round(weighted);
}

export function calculateSubjectReadiness(
  chapters: SyllabusChapter[],
  subject?: Subject
): number {
  const filtered = subject ? chapters.filter((c) => c.subject === subject) : chapters;
  if (filtered.length === 0) return 0;
  const total = filtered.reduce((acc, ch) => acc + calculateChapterMastery(ch), 0);
  return Math.round(total / filtered.length);
}

export function advanceQuests(
  quests: DailyQuest[],
  metric: QuestMetric,
  delta: number
): DailyQuest[] {
  if (delta <= 0) return quests;
  return quests.map((q) => {
    if (q.metric !== metric) return q;
    return {
      ...q,
      progress: Math.min(q.target, q.progress + delta),
    };
  });
}

export function claimQuestReward(
  quests: DailyQuest[],
  questId: string
): { quests: DailyQuest[]; xpEarned: number; coinsEarned: number; title: string } | null {
  const targetQuest = quests.find((q) => q.id === questId);
  if (!targetQuest || targetQuest.claimed || targetQuest.progress < targetQuest.target) {
    return null;
  }

  return {
    quests: quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
    xpEarned: targetQuest.xpReward,
    coinsEarned: targetQuest.coinReward,
    title: targetQuest.title,
  };
}

export function validateMockSubjectInput(input: MockSubjectScore): string | null {
  if (input.total <= 0) return 'Total questions must be greater than 0.';
  if (input.correct < 0 || input.wrong < 0) return 'Counts cannot be negative.';
  if (input.correct + input.wrong > input.total) {
    return `Attempted (${input.correct + input.wrong}) cannot exceed total (${input.total}).`;
  }
  return null;
}

export function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const NEET_EXAM_DATE_ISO = '2027-05-02';
const PREP_WINDOW_DAYS = 730;

export interface NeetCountdownInfo {
  daysLeft: number;
  weeksLeft: number;
  remainingDaysAfterWeeks: number;
  progressPercent: number;
  isExamDay: boolean;
  isPast: boolean;
  formattedDate: string;
}

export function calculateNeetCountdown(
  examDateIso: string = NEET_EXAM_DATE_ISO,
  referenceDate: Date = new Date()
): NeetCountdownInfo {
  const [yearStr, monthStr, dayStr] = examDateIso.split('-');
  const year = Number(yearStr) || 2027;
  const month = (Number(monthStr) || 5) - 1;
  const day = Number(dayStr) || 2;

  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const examUtc = Date.UTC(year, month, day);
  const rawDiffDays = Math.round((examUtc - todayUtc) / (1000 * 60 * 60 * 24));
  const daysLeft = Math.max(0, rawDiffDays);
  const weeksLeft = Math.floor(daysLeft / 7);
  const remainingDaysAfterWeeks = daysLeft % 7;

  const progressPercent = Math.max(
    0,
    Math.min(100, Math.round(((PREP_WINDOW_DAYS - daysLeft) / PREP_WINDOW_DAYS) * 100))
  );

  const monthNames = [
    'JAN',
    'FEB',
    'MAR',
    'APR',
    'MAY',
    'JUN',
    'JUL',
    'AUG',
    'SEP',
    'OCT',
    'NOV',
    'DEC',
  ];
  const formattedDate = `${day} ${monthNames[month] ?? 'MAY'} ${year}`;

  return {
    daysLeft,
    weeksLeft,
    remainingDaysAfterWeeks,
    progressPercent,
    isExamDay: rawDiffDays === 0,
    isPast: rawDiffDays < 0,
    formattedDate,
  };
}

export function createZeroedState(current: AppState): AppState {
  return {
    ...current,
    examDate: NEET_EXAM_DATE_ISO,
    totalXp: 0,
    coins: 0,
    streakDays: 0,
    comboCount: 0,
    todayMinutes: 0,
    todayMcqs: 0,
    todayNcertPages: 0,
    todayLectures: 0,
    quests: current.quests.map((q) => ({
      ...q,
      progress: 0,
      claimed: false,
    })),
    chapters: current.chapters.map((ch) => ({
      ...ch,
      lecturesDone: 0,
      ncertReads: 0,
      notesRevisions: 0,
      mcqsSolved: 0,
      lastStudied: 'Not started',
    })),
    mocks: [],
    activities: [],
    redemptions: [],
    weeklyLog: current.weeklyLog.map((d) => ({
      ...d,
      minutes: 0,
      mcqs: 0,
    })),
  };
}

