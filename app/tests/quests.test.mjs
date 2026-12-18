import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS_STILL_COMING, isWaiting, questStatus, questsInPlay } from '../src/quests/logic.js';

const quests = [
  { id: 'numeria.q1', goal: { type: 'complete_lessons', count: 3 }, rewards: {} },
  { id: 'numeria.q3', goal: { type: 'complete_world' }, rewards: { itemId: 'item.x' } },
];
// A made-up world still on its sample lesson.
LESSONS_STILL_COMING.add('sampleworld');
const sample = { id: 'sampleworld', lessons: [{ id: 'numeria.l01' }] };

test('a "finish the world" quest waits while the world is on its sample lessons', () => {
  assert.equal(isWaiting('sampleworld', quests[1]), true);
  assert.equal(isWaiting('sampleworld', quests[0]), false);
  assert.equal(isWaiting('someworld', quests[1]), false);
  assert.deepEqual(
    questsInPlay('sampleworld', quests).map((q) => q.id),
    ['numeria.q1'],
  );
});

test('the quest log shows the waiting quest as not done, even with every sample lesson finished', () => {
  const [q1, q3] = questStatus(sample, quests, { 'numeria.l01': 3 }, {});
  assert.deepEqual([q1.progress, q1.target, q1.done, q1.waiting], [1, 3, false, false]);
  assert.deepEqual([q3.progress, q3.done, q3.waiting], [0, false, true]);
});

test('a quest already completed stays completed and full', () => {
  const [q1] = questStatus(sample, quests, {}, { 'numeria.q1': { completedAt: 1 } });
  assert.deepEqual([q1.completed, q1.progress, q1.target], [true, 3, 3]);
});

test('Numeria has all its lessons now, so its "finish the world" quest is in play', () => {
  assert.equal(isWaiting('numeria', quests[1]), false);
  assert.deepEqual(
    questsInPlay('numeria', quests).map((q) => q.id),
    ['numeria.q1', 'numeria.q3'],
  );
});
