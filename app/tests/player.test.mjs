import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_NAME, NAME_MAX, cleanName } from '../src/player.js';

test('a new player is called Quester', () => {
  assert.equal(DEFAULT_NAME, 'Quester');
});

test('names are tidied and kept short', () => {
  assert.equal(cleanName('  Mia   Rose '), 'Mia Rose');
  assert.equal(cleanName('A'.repeat(30)).length, NAME_MAX);
});

test('an empty name goes back to Quester', () => {
  assert.equal(cleanName('   '), 'Quester');
  assert.equal(cleanName(undefined), 'Quester');
});
