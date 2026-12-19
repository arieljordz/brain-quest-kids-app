import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanStats, formatCount, groupCount, isStale, REFRESH_MS } from '../src/stats/logic.js';

test('only counts of 10 or more are kept, whatever the server says', () => {
  const stats = cleanStats({
    minimum: 3,
    worlds: { numeria: 312, letterwood: 4 },
    lessons: { 'numeria.l01': 10, 'numeria.l02': 9, 'numeria.l03': '50', 'numeria.l04': 12.5 },
  });
  assert.deepEqual(stats, { worlds: { numeria: 312 }, lessons: { 'numeria.l01': 10 } });
});

test('a higher minimum from the server is respected', () => {
  assert.deepEqual(cleanStats({ minimum: 20, worlds: { a: 19, b: 20 }, lessons: {} }), {
    worlds: { b: 20 },
    lessons: {},
  });
});

test('an odd answer is ignored', () => {
  assert.equal(cleanStats(null), null);
  assert.equal(cleanStats('nope'), null);
  assert.deepEqual(cleanStats({ worlds: [1, 2], lessons: null }), { worlds: {}, lessons: {} });
});

test('a count shows only when there is one of at least 10', () => {
  assert.equal(groupCount({ numeria: 42 }, 'numeria'), 42);
  assert.equal(groupCount({ numeria: 9 }, 'numeria'), null);
  assert.equal(groupCount({}, 'numeria'), null);
  assert.equal(groupCount(undefined, 'numeria'), null);
});

test('numbers are fetched again after an hour', () => {
  const now = 1_000_000_000;
  assert.equal(isStale(0, now), true);
  assert.equal(isStale(now - REFRESH_MS + 1, now), false);
  assert.equal(isStale(now - REFRESH_MS, now), true);
});

test('counts are written with thousands commas', () => {
  assert.equal(formatCount(10), '10');
  assert.equal(formatCount(1240), '1,240');
  assert.equal(formatCount(1234567), '1,234,567');
});
