import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EMPTY_PROGRESS, applyLessonRun } from '../src/lesson/progress.js';

const ACHIEVEMENTS = JSON.parse(
  readFileSync(new URL('../../content/global/achievements.json', import.meta.url), 'utf8'),
);
const game = {
  achievements: ACHIEVEMENTS,
  worlds: [{ id: 'numeria', lessonIds: ['numeria.l01', 'numeria.l02'] }],
  isShopItem: () => false,
};
const perfect8 = Array(8).fill({ correct: true, tries: 1 });
const DAY1 = new Date(2027, 0, 5, 10).getTime();
const DAY2 = new Date(2027, 0, 6, 10).getTime();
const ids = (outcome) => outcome.achievements.map((a) => a.id);

test('a first perfect lesson unlocks two badges at once, with their coins', () => {
  const { progress, outcome } = applyLessonRun(
    EMPTY_PROGRESS,
    'numeria.l01',
    perfect8,
    null,
    DAY1,
    game,
  );
  assert.deepEqual(ids(outcome), ['ach.first-light', 'ach.shining-star']);
  assert.equal(outcome.achievements[0].emoji, '🕯️');
  assert.equal(outcome.totalCoins, outcome.coins + 50);
  assert.equal(progress.coins, outcome.totalCoins);
  assert.deepEqual(Object.keys(progress.achievements), ['ach.first-light', 'ach.shining-star']);
});

test('each badge unlocks once', () => {
  const first = applyLessonRun(EMPTY_PROGRESS, 'numeria.l01', perfect8, null, DAY1, game);
  const again = applyLessonRun(first.progress, 'numeria.l01', perfect8, null, DAY1, game);
  assert.deepEqual(ids(again.outcome), []);
  assert.equal(again.outcome.totalCoins, again.outcome.coins);
});

test('days played count once per day', () => {
  let p = applyLessonRun(EMPTY_PROGRESS, 'numeria.l01', perfect8, null, DAY1, game).progress;
  p = applyLessonRun(p, 'numeria.l02', perfect8, null, DAY1 + 3600e3, game).progress;
  assert.equal(p.daysPlayed, 1);
  p = applyLessonRun(p, 'numeria.l01', perfect8, null, DAY2, game).progress;
  assert.equal(p.daysPlayed, 2);
  assert.equal(p.lastDayPlayed, '2027-01-06');
});

test('finishing every lesson of a world unlocks its hero badge', () => {
  const first = applyLessonRun(EMPTY_PROGRESS, 'numeria.l01', perfect8, null, DAY1, game);
  const second = applyLessonRun(first.progress, 'numeria.l02', perfect8, null, DAY1, game);
  assert.ok(ids(second.outcome).includes('ach.numeria-hero'));
});

test('a third-try answer counts toward Never Give Up', () => {
  const run = [...perfect8.slice(0, 7), { correct: true, tries: 3 }];
  const { progress, outcome } = applyLessonRun(
    EMPTY_PROGRESS,
    'numeria.l01',
    run,
    null,
    DAY1,
    game,
  );
  assert.equal(progress.retrySuccesses, 1);
  assert.ok(ids(outcome).includes('ach.never-give-up'));
});

test('no badge rules, no badges (the dev screens)', () => {
  const { outcome } = applyLessonRun(EMPTY_PROGRESS, 'numeria.l01', perfect8);
  assert.deepEqual(outcome.achievements, []);
});
