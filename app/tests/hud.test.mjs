import test from 'node:test';
import assert from 'node:assert/strict';
import { countUpSteps } from '../src/hud/logic.js';
import { shade } from '../src/theme/shade.js';

test('new stars from a lesson are counted in one at a time', () => {
  assert.deepEqual(countUpSteps(44, 47), [45, 46, 47]);
});

test('a big gain takes a few larger steps and ends on the total', () => {
  const steps = countUpSteps(0, 100);
  assert.equal(steps.length, 6);
  assert.equal(steps.at(-1), 100);
});

test('nothing counts up on opening the app, with no new stars, or after a reset', () => {
  assert.deepEqual(countUpSteps(null, 47), []);
  assert.deepEqual(countUpSteps(47, 47), []);
  assert.deepEqual(countUpSteps(47, 0), []);
});

test('shade lightens toward white and darkens toward black', () => {
  assert.equal(shade('#6C4CE0', 0), '#6C4CE0');
  assert.equal(shade('#6C4CE0', 1), '#FFFFFF');
  assert.equal(shade('#6C4CE0', -1), '#000000');
  assert.equal(shade('#804020', -0.5), '#402010');
});
