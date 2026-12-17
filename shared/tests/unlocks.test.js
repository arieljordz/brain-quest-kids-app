'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { currentNodeIndex, nodeStates, worldSummary } = require('../unlocks');

const ids = ['w.l01', 'w.l02', 'w.l03', 'w.l04'];
const states = (best) => nodeStates(ids, best).map((n) => n.state);

test('on a new profile only the first node is open', () => {
  assert.deepEqual(states({}), ['available', 'locked', 'locked', 'locked']);
  assert.equal(currentNodeIndex(nodeStates(ids, {})), 0);
});

test('finishing a lesson with any stars unlocks the next one', () => {
  assert.deepEqual(states({ 'w.l01': 1 }), ['completed', 'available', 'locked', 'locked']);
  assert.deepEqual(states({ 'w.l01': 3, 'w.l02': 2 }), [
    'completed',
    'completed',
    'available',
    'locked',
  ]);
});

test('completed nodes keep their stars', () => {
  const nodes = nodeStates(ids, { 'w.l01': 3, 'w.l02': 1 });
  assert.deepEqual(
    nodes.map((n) => n.stars),
    [3, 1, 0, 0],
  );
});

test('the avatar stands on the next node to play, or the last one when all are done', () => {
  assert.equal(currentNodeIndex(nodeStates(ids, { 'w.l01': 2 })), 1);
  const all = { 'w.l01': 3, 'w.l02': 3, 'w.l03': 1, 'w.l04': 2 };
  assert.deepEqual(states(all), ['completed', 'completed', 'completed', 'completed']);
  assert.equal(currentNodeIndex(nodeStates(ids, all)), 3);
  assert.equal(currentNodeIndex([]), -1);
});

test('odd saved data: stars are clamped, and a finished node opens the one after it', () => {
  const nodes = nodeStates(ids, { 'w.l01': 7, 'w.l03': 2, 'w.l02': -1 });
  assert.deepEqual(
    nodes.map((n) => [n.state, n.stars]),
    [
      ['completed', 3],
      ['available', 0],
      ['completed', 2],
      ['available', 0],
    ],
  );
});

test('world totals for the world select card', () => {
  assert.deepEqual(worldSummary(nodeStates(ids, { 'w.l01': 3, 'w.l02': 1 })), {
    stars: 4,
    maxStars: 12,
    lit: 2,
    total: 4,
  });
  assert.deepEqual(worldSummary([]), { stars: 0, maxStars: 0, lit: 0, total: 0 });
});

test('a long map (24 nodes) works the same way', () => {
  const many = Array.from({ length: 24 }, (_, i) => `w.l${String(i + 1).padStart(2, '0')}`);
  const best = Object.fromEntries(many.slice(0, 10).map((id) => [id, 2]));
  const nodes = nodeStates(many, best);
  assert.equal(nodes.filter((n) => n.state === 'completed').length, 10);
  assert.equal(nodes[10].state, 'available');
  assert.equal(nodes.filter((n) => n.state === 'locked').length, 13);
  assert.equal(currentNodeIndex(nodes), 10);
});
