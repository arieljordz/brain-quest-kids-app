import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_PROGRESS,
  applyLessonRun,
  shouldCelebrate,
  statsOf,
} from '../src/lesson/progress.js';

const perfect8 = Array(8).fill({ correct: true, tries: 1 });
const shaky8 = [
  ...Array(5).fill({ correct: true, tries: 1 }),
  ...Array(3).fill({ correct: false, tries: 3 }),
];

test('a first perfect run of an 8-activity lesson', () => {
  const { progress, outcome } = applyLessonRun(undefined, 'numeria.l01', perfect8);
  // 8 × 10 + 20 XP; 8 × 1 + 10 + 3 × 5 coins
  assert.equal(outcome.xp, 100);
  assert.equal(outcome.coins, 33);
  assert.equal(outcome.stars, 3);
  assert.deepEqual(outcome.levelUp, { from: 1, to: 2 });
  assert.equal(outcome.xpBefore, 0);
  assert.equal(progress.xp, 100);
  assert.equal(progress.coins, 33);
  assert.deepEqual(progress.lessons['numeria.l01'], { bestStars: 3, completions: 1 });
});

test('a replay keeps the best stars, counts the completion and pays the replay rates', () => {
  const first = applyLessonRun(EMPTY_PROGRESS, 'numeria.l01', perfect8).progress;
  const { progress, outcome } = applyLessonRun(first, 'numeria.l01', shaky8);
  assert.equal(outcome.firstTime, false);
  assert.equal(outcome.stars, 1);
  assert.equal(outcome.xp, 5 * 10 + 3 * 2 + 10);
  assert.equal(outcome.coins, 5 + 2);
  assert.deepEqual(progress.lessons['numeria.l01'], { bestStars: 3, completions: 2 });
  assert.equal(progress.xp, 100 + 66);
});

test('stats for the HUD add up best stars across lessons', () => {
  let p = applyLessonRun(EMPTY_PROGRESS, 'numeria.l01', perfect8).progress;
  p = applyLessonRun(p, 'letterwood.l01', shaky8).progress;
  const s = statsOf(p);
  assert.equal(s.totalStars, 3 + 1);
  assert.equal(s.level, 2);
  assert.equal(s.coins, p.coins);
  assert.deepEqual(statsOf(undefined), {
    level: 1,
    xpIntoLevel: 0,
    xpForNextLevel: 100,
    fraction: 0,
    xp: 0,
    coins: 0,
    totalStars: 0,
  });
});

test('the level-up celebration plays once per new level', () => {
  const outcome = { levelUp: { from: 1, to: 2 } };
  assert.equal(shouldCelebrate(outcome, 1), true);
  assert.equal(shouldCelebrate(outcome, 2), false); // already shown
  assert.equal(shouldCelebrate({ levelUp: null }, 1), false);
});
