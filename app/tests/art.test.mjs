import test from 'node:test';
import assert from 'node:assert/strict';
import { handAngles, symbolArt } from '../src/art/symbols.js';

test('clock emoji become clock faces with the right time', () => {
  assert.deepEqual(symbolArt('🕐'), { type: 'clock', hour: 1, minute: 0 });
  assert.deepEqual(symbolArt('🕒'), { type: 'clock', hour: 3, minute: 0 });
  assert.deepEqual(symbolArt('🕛'), { type: 'clock', hour: 12, minute: 0 });
  assert.deepEqual(symbolArt('🕝'), { type: 'clock', hour: 2, minute: 30 });
  assert.deepEqual(symbolArt('🕧'), { type: 'clock', hour: 12, minute: 30 });
});

test('the shapes used in the lessons are drawn', () => {
  for (const [symbol, shape] of [
    ['🔵', 'circle'],
    ['🟠', 'circle'],
    ['🔺', 'triangle'],
    ['🟦', 'square'],
    ['🟩', 'square'],
    ['▬', 'rectangle'],
  ]) {
    assert.equal(symbolArt(symbol)?.shape, shape, symbol);
  }
});

test('anything else stays as text', () => {
  for (const text of ['⭐', '🍎', 'cat', '3', '🕒🕒', '🔺 red', '', undefined]) {
    assert.equal(symbolArt(text), null, String(text));
  }
});

test('clock hands point the right way', () => {
  assert.deepEqual(handAngles(3, 0), { hour: 90, minute: 0 });
  assert.deepEqual(handAngles(12, 0), { hour: 0, minute: 0 });
  // Half past 6: the hour hand is halfway between 6 and 7.
  assert.deepEqual(handAngles(6, 30), { hour: 195, minute: 180 });
});
