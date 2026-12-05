import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceQuests,
  calculateChapterMastery,
  calculateMockTotals,
  calculateNeetCountdown,
  calculateNeetScore,
  calculateSubjectReadiness,
  claimQuestReward,
  computeMockStats,
  computeXpReward,
  createZeroedState,
  formatTimerSeconds,
  getComboMultiplier,
  getRankInfo,
  validateMockSubjectInput,
} from './gamification';
import { INITIAL_STATE } from '../data/seedData';

test('NEET +4/-1 scoring calculates score, maxScore, and accuracy accurately', () => {
  const result = calculateNeetScore(160, 10, 180);
  assert.equal(result.score, 630);
  assert.equal(result.maxScore, 720);
  assert.equal(result.attempted, 170);
  assert.equal(result.unattempted, 10);
  assert.equal(result.accuracy, 94);
});

test('NEET scoring handles zero attempted without NaN', () => {
  const result = calculateNeetScore(0, 0, 45);
  assert.equal(result.score, 0);
  assert.equal(result.accuracy, 0);
  assert.equal(result.unattempted, 45);
});

test('Rank progression climbs levels and transitions medical rank titles', () => {
  const cadet = getRankInfo(0);
  assert.equal(cadet.level, 1);
  assert.equal(cadet.rankTitle, 'Pre-Med Cadet');
  assert.equal(cadet.xpForNextLevel, 250);

  // Level 1 needs 250, Level 2 needs 400 -> 650 reaches Level 3 (NCERT Ranger)
  const ranger = getRankInfo(650);
  assert.equal(ranger.level, 3);
  assert.equal(ranger.rankTitle, 'NCERT Ranger');
  assert.equal(ranger.currentLevelXp, 0);
});

test('Combo multiplier scales from 1.0x up to 2.0x Flow State', () => {
  assert.equal(getComboMultiplier(0), 1.0);
  assert.equal(getComboMultiplier(3), 1.25);
  assert.equal(getComboMultiplier(6), 1.5);
  assert.equal(getComboMultiplier(10), 2.0);

  const reward = computeXpReward(40, 10);
  assert.equal(reward.totalXp, 80);
  assert.equal(reward.bonusXp, 40);
  assert.equal(reward.multiplier, 2.0);
  assert.ok(reward.coins > 0);
});

test('Mock totals and summary stats match official NEET 720 math', () => {
  const totals = calculateMockTotals(INITIAL_STATE.mocks[0]);
  // Physics: 37*4 - 5 = 143, Chem: 39*4 - 4 = 152, Bio: 83*4 - 5 = 327 => 622
  assert.equal(totals.physicsScore, 143);
  assert.equal(totals.chemistryScore, 152);
  assert.equal(totals.biologyScore, 327);
  assert.equal(totals.totalScore, 622);
  assert.equal(totals.maxScore, 720);

  const stats = computeMockStats(INITIAL_STATE.mocks);
  assert.equal(stats.count, 4);
  assert.equal(stats.latestScore, 622);
  assert.equal(stats.bestScore, 622);
  assert.ok(stats.deltaFromPrevious !== null && stats.deltaFromPrevious > 0);
});

test('Chapter mastery and subject readiness calculate weighted completion', () => {
  const fullyDone = INITIAL_STATE.chapters[0]; // 4/4 lec, 3 ncert, 2 notes, 75/75 mcqs
  assert.equal(calculateChapterMastery(fullyDone), 100);

  const bioReadiness = calculateSubjectReadiness(INITIAL_STATE.chapters, 'Biology');
  assert.ok(bioReadiness > 50 && bioReadiness <= 100);
});

test('Daily quests advance cleanly and cannot be double-claimed', () => {
  const updated = advanceQuests(INITIAL_STATE.quests, 'ncertPages', 5);
  const ncertQuest = updated.find((q) => q.id === 'q-ncert')!;
  assert.equal(ncertQuest.progress, 15); // clamped to target

  const claim1 = claimQuestReward(updated, 'q-ncert');
  assert.ok(claim1 !== null);
  assert.equal(claim1.xpEarned, 120);
  assert.equal(claim1.coinsEarned, 45);

  const claim2 = claimQuestReward(claim1.quests, 'q-ncert');
  assert.equal(claim2, null);
});

test('Mock input validator rejects impossible attempt totals', () => {
  assert.equal(validateMockSubjectInput({ correct: 40, wrong: 10, total: 45 }) !== null, true);
  assert.equal(validateMockSubjectInput({ correct: 40, wrong: 5, total: 45 }), null);
});

test('Timer formatter formats mm:ss with leading zeros', () => {
  assert.equal(formatTimerSeconds(0), '00:00');
  assert.equal(formatTimerSeconds(65), '01:05');
  assert.equal(formatTimerSeconds(1500), '25:00');
});

test('NEET countdown calculates exact calendar days to 2 May 2027', () => {
  const fromDec5 = calculateNeetCountdown('2027-05-02', new Date(2026, 11, 5, 23, 45));
  assert.equal(fromDec5.daysLeft, 148);
  assert.equal(fromDec5.weeksLeft, 21);
  assert.equal(fromDec5.remainingDaysAfterWeeks, 1);
  assert.equal(fromDec5.formattedDate, '2 MAY 2027');
  assert.equal(fromDec5.isExamDay, false);
  assert.equal(fromDec5.isPast, false);

  const onExamDay = calculateNeetCountdown('2027-05-02', new Date(2027, 4, 2, 8, 0));
  assert.equal(onExamDay.daysLeft, 0);
  assert.equal(onExamDay.isExamDay, true);
  assert.equal(onExamDay.progressPercent, 100);

  const afterExam = calculateNeetCountdown('2027-05-02', new Date(2027, 4, 10));
  assert.equal(afterExam.daysLeft, 0);
  assert.equal(afterExam.isPast, true);
});

test('createZeroedState resets all progress counters, chapters, mocks, and logs to zero', () => {
  const zeroed = createZeroedState(INITIAL_STATE);

  assert.equal(zeroed.totalXp, 0);
  assert.equal(zeroed.coins, 0);
  assert.equal(zeroed.streakDays, 0);
  assert.equal(zeroed.comboCount, 0);
  assert.equal(zeroed.todayMinutes, 0);
  assert.equal(zeroed.todayMcqs, 0);
  assert.equal(zeroed.todayNcertPages, 0);
  assert.equal(zeroed.todayLectures, 0);
  assert.equal(zeroed.mocks.length, 0);
  assert.equal(zeroed.activities.length, 0);
  assert.equal(zeroed.redemptions.length, 0);
  assert.equal(calculateSubjectReadiness(zeroed.chapters, 'Biology'), 0);
  assert.equal(calculateSubjectReadiness(zeroed.chapters, 'Chemistry'), 0);
  assert.equal(calculateSubjectReadiness(zeroed.chapters, 'Physics'), 0);
  assert.equal(
    zeroed.quests.every((q) => q.progress === 0 && !q.claimed),
    true
  );
  assert.equal(
    zeroed.weeklyLog.every((d) => d.minutes === 0 && d.mcqs === 0),
    true
  );
  assert.equal(zeroed.rewards.length, INITIAL_STATE.rewards.length);
  assert.equal(zeroed.examDate, '2027-05-02');
});
