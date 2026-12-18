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

// Quests (GDD §10): a world of 4 lessons with two quests.
const world = {
  lessonIds: ['w.l01', 'w.l02', 'w.l03', 'w.l04'],
  quests: [
    {
      id: 'w.q1',
      title: 'Three crystals',
      completeText: 'Done!',
      goal: { type: 'complete_lessons', count: 3 },
      rewards: { xp: 50, coins: 30 },
    },
    {
      id: 'w.q2',
      title: 'All of them',
      completeText: 'All done!',
      goal: { type: 'complete_world' },
      rewards: { xp: 50, coins: 30, itemId: 'item.accessory.test' },
    },
  ],
};
const play = (progress, lessonId, attempts = perfect8, now = 1000) =>
  applyLessonRun(progress, lessonId, attempts, world, now);

test('a quest completes on the lesson that reaches its goal and adds its reward', () => {
  let p = play(undefined, 'w.l01').progress;
  p = play(p, 'w.l02').progress;
  const before = { xp: p.xp, coins: p.coins };
  const { progress, outcome } = play(p, 'w.l03', perfect8, 5000);
  assert.deepEqual(
    outcome.quests.map((q) => q.id),
    ['w.q1'],
  );
  assert.equal(outcome.questXp, 50);
  assert.equal(outcome.questCoins, 30);
  assert.equal(outcome.totalXp, outcome.xp + 50);
  assert.equal(progress.xp, before.xp + outcome.xp + 50);
  assert.equal(progress.coins, before.coins + outcome.coins + 30);
  assert.deepEqual(progress.quests, { 'w.q1': { completedAt: 5000 } });
});

test('a quest reward is given exactly once, even on replays', () => {
  let p;
  for (const id of ['w.l01', 'w.l02', 'w.l03']) p = play(p, id).progress;
  const replay = play(p, 'w.l03');
  assert.deepEqual(replay.outcome.quests, []);
  assert.equal(replay.outcome.questXp, 0);
  assert.equal(replay.progress.xp, p.xp + replay.outcome.xp);
  assert.deepEqual(replay.progress.quests, p.quests);
});

test('the last quest gives its item, and quest XP counts toward a level-up', () => {
  let p;
  for (const id of ['w.l01', 'w.l02', 'w.l03']) p = play(p, id).progress;
  const last = play(p, 'w.l04');
  assert.deepEqual(
    last.outcome.quests.map((q) => q.id),
    ['w.q2'],
  );
  assert.deepEqual(last.progress.items, ['item.accessory.test']);
  // 3 perfect runs + quest 1 = 350 XP (level 3); the 4th run (100) + quest 2 (50) reach 500.
  assert.equal(p.xp, 350);
  assert.equal(last.progress.xp, 500);
  assert.deepEqual(last.outcome.levelUp, { from: 3, to: 4 });
});

test('quest progress is separate per child', () => {
  const a = play(play(play(undefined, 'w.l01').progress, 'w.l02').progress, 'w.l03').progress;
  const b = play(undefined, 'w.l01').progress;
  assert.ok(a.quests['w.q1']);
  assert.deepEqual(b.quests, {});
});

test('without a world, no quests are checked', () => {
  const { progress, outcome } = applyLessonRun(undefined, 'numeria.l01', perfect8);
  assert.deepEqual(outcome.quests, []);
  assert.deepEqual(progress.quests, {});
});
