import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREAK_MS,
  NUDGE_AFTER_MS,
  noteAppActive,
  notePlay,
  resetBreakNudge,
  takeNudge,
} from '../src/lesson/breakNudge.js';

const MIN = 60 * 1000;

test('no nudge before 20 minutes of play, then one, then again 20 minutes later', () => {
  resetBreakNudge();
  assert.equal(takeNudge(0), false, 'nothing played yet');
  notePlay(0);
  notePlay(5 * MIN); // a later lesson doesn't restart the count
  assert.equal(takeNudge(19 * MIN), false);
  assert.equal(takeNudge(NUDGE_AFTER_MS), true);
  assert.equal(takeNudge(NUDGE_AFTER_MS + MIN), false, 'only once');
  assert.equal(takeNudge(2 * NUDGE_AFTER_MS), true);
});

test('10 minutes away from the app counts as a break; a quick switch does not', () => {
  resetBreakNudge();
  notePlay(0);
  noteAppActive(false, 15 * MIN);
  noteAppActive(true, 17 * MIN); // 2 minutes away
  assert.equal(takeNudge(20 * MIN), true);

  resetBreakNudge();
  notePlay(0);
  noteAppActive(false, 15 * MIN);
  noteAppActive(true, 15 * MIN + BREAK_MS);
  assert.equal(takeNudge(30 * MIN), false, 'rested, so the count starts again');
  notePlay(30 * MIN);
  assert.equal(takeNudge(49 * MIN), false);
  assert.equal(takeNudge(50 * MIN), true);
});
