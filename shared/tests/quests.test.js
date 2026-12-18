'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  currentQuest,
  newlyCompletedQuests,
  questProgress,
  questRewards,
  questTarget,
} = require('../quests');

const world = Array.from({ length: 10 }, (_, i) => `w.l${String(i + 1).padStart(2, '0')}`);
const quest = (id, goal, rewards = { xp: 50, coins: 30 }) => ({ id, worldId: 'w', goal, rewards });

const q1 = quest('w.q1', { type: 'complete_lessons', count: 3 });
const q2 = quest('w.q2', { type: 'earn_stars', count: 15 });
const q3 = quest(
  'w.q3',
  { type: 'complete_world' },
  { xp: 50, coins: 30, itemId: 'item.accessory.test' },
);
const qp = quest('w.qp', { type: 'perfect_lessons', count: 3 });

const best = (...stars) => Object.fromEntries(stars.map((s, i) => [world[i], s]));

test('complete_lessons counts finished lessons in the world', () => {
  assert.deepEqual(questProgress(q1, world, {}), { progress: 0, target: 3, done: false });
  assert.deepEqual(questProgress(q1, world, best(1, 3)), { progress: 2, target: 3, done: false });
  assert.deepEqual(questProgress(q1, world, best(1, 2, 1)), { progress: 3, target: 3, done: true });
  // Progress is capped at the target for the progress bar.
  assert.deepEqual(questProgress(q1, world, best(3, 3, 3, 3, 3)).progress, 3);
});

test('earn_stars adds up best stars in the world', () => {
  assert.deepEqual(questProgress(q2, world, best(3, 2, 1)), {
    progress: 6,
    target: 15,
    done: false,
  });
  assert.equal(questProgress(q2, world, best(3, 3, 3, 3, 3)).done, true);
  assert.equal(questProgress(q2, world, best(3, 3, 3, 3, 2)).done, false);
});

test('perfect_lessons counts lessons with 3 stars', () => {
  assert.deepEqual(questProgress(qp, world, best(3, 2, 3)), {
    progress: 2,
    target: 3,
    done: false,
  });
  assert.equal(questProgress(qp, world, best(3, 2, 3, 3)).done, true);
});

test('complete_world needs every lesson on the map', () => {
  assert.equal(questTarget(q3, world), 10);
  assert.equal(questProgress(q3, world, best(1, 1, 1, 1, 1, 1, 1, 1, 1)).done, false);
  assert.equal(questProgress(q3, world, best(1, 1, 1, 1, 1, 1, 1, 1, 1, 1)).done, true);
  // A world without lessons can't be completed.
  assert.deepEqual(questProgress(q3, [], {}), { progress: 0, target: 0, done: false });
});

test('only lessons of the quest world count', () => {
  const stars = { 'other.l01': 3, 'other.l02': 3, 'other.l03': 3, [world[0]]: 1 };
  assert.equal(questProgress(q1, world, stars).progress, 1);
  assert.equal(questProgress(q2, world, stars).progress, 1);
});

test('a quest is newly completed only once', () => {
  const stars = best(3, 3, 3, 3, 3);
  const quests = [q1, q2, q3];
  assert.deepEqual(
    newlyCompletedQuests(quests, world, stars).map((q) => q.id),
    ['w.q1', 'w.q2'],
  );
  const completed = { 'w.q1': { completedAt: 1 }, 'w.q2': { completedAt: 1 } };
  assert.deepEqual(newlyCompletedQuests(quests, world, stars, completed), []);
});

test('quest rewards add up, with unique items', () => {
  assert.deepEqual(questRewards([q1, q3]), {
    xp: 100,
    coins: 60,
    itemIds: ['item.accessory.test'],
  });
  assert.deepEqual(questRewards([]), { xp: 0, coins: 0, itemIds: [] });
});

test('the guide gives the first quest not yet completed', () => {
  assert.equal(currentQuest([q1, q2, q3], {}).id, 'w.q1');
  assert.equal(currentQuest([q1, q2, q3], { 'w.q1': {} }).id, 'w.q2');
  assert.equal(currentQuest([q1, q2, q3], { 'w.q1': {}, 'w.q2': {}, 'w.q3': {} }), null);
});
