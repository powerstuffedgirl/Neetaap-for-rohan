export type Subject = 'Biology' | 'Chemistry' | 'Physics';

export type StudyMode =
  | 'Reading NCERT'
  | 'Watching Lecture'
  | 'Revising Notes'
  | 'Solving MCQs'
  | 'Mock Analysis';

export type NavTab = 'overview' | 'focus' | 'mocks' | 'syllabus' | 'rewards';

export type QuestMetric = 'mcqs' | 'ncertPages' | 'lectures' | 'focusMinutes' | 'notes';

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  metric: QuestMetric;
  progress: number;
  target: number;
  unit: string;
  xpReward: number;
  coinReward: number;
  claimed: boolean;
}

export interface SyllabusChapter {
  id: string;
  subject: Subject;
  unit: string;
  name: string;
  weightage: 'High' | 'Medium' | 'Core';
  lecturesDone: number;
  lecturesTotal: number;
  ncertReads: number;
  notesRevisions: number;
  mcqsSolved: number;
  mcqTarget: number;
  lastStudied: string;
}

export interface MockSubjectScore {
  correct: number;
  wrong: number;
  total: number;
}

export interface MockTestEntry {
  id: string;
  title: string;
  date: string;
  type: 'Full Syllabus' | 'Part Syllabus';
  physics: MockSubjectScore;
  chemistry: MockSubjectScore;
  biology: MockSubjectScore;
  mistakeTag: 'Silly Mistakes' | 'Conceptual Gap' | 'Time Pressure' | 'Formula Slip' | 'Balanced';
  notes: string;
}

export interface StudyActivity {
  id: string;
  timestamp: string;
  subject: Subject;
  mode: StudyMode;
  summary: string;
  xpEarned: number;
  coinsEarned: number;
  comboMultiplier: number;
}

export interface RewardItem {
  id: string;
  title: string;
  category: 'Break' | 'Treat' | 'Leisure' | 'Milestone';
  costCoins: number;
  durationOrDetail: string;
}

export interface RedemptionRecord {
  id: string;
  rewardTitle: string;
  costCoins: number;
  redeemedAt: string;
}

export interface PracticeQuestion {
  id: string;
  subject: Subject;
  chapter: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  source: string;
}

export interface StudyDayLog {
  dateLabel: string;
  minutes: number;
  mcqs: number;
}

export interface AppState {
  aspirantName: string;
  targetScore: number;
  examDate: string;
  totalXp: number;
  coins: number;
  streakDays: number;
  comboCount: number;
  todayMinutes: number;
  todayMcqs: number;
  todayNcertPages: number;
  todayLectures: number;
  dailyMcqGoal: number;
  dailyMinutesGoal: number;
  soundEnabled: boolean;
  darkMode: boolean;
  quests: DailyQuest[];
  chapters: SyllabusChapter[];
  mocks: MockTestEntry[];
  activities: StudyActivity[];
  rewards: RewardItem[];
  redemptions: RedemptionRecord[];
  weeklyLog: StudyDayLog[];
}

export interface DopamineBurst {
  id: string;
  label: string;
  subtitle?: string;
  xp: number;
  coins: number;
  multiplier: number;
  isLevelUp?: boolean;
  newRankTitle?: string;
}
