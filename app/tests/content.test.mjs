import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  CHECK_AGAIN_MS,
  CONTENT_FORMAT,
  applyUpdate,
  cleanLesson,
  isDue,
  startingState,
} from '../src/content/logic.js';

const packs = new URL('../../content/packs/', import.meta.url);
const readLesson = (id) =>
  JSON.parse(readFileSync(new URL(`${id.split('.')[0]}/lessons/${id}.json`, packs), 'utf8'));
const l01 = readLesson('numeria.l01');
const bundled = (id) => (id === 'numeria.l01' ? l01 : null);

test('every lesson built into the app passes the phone’s check', () => {
  let count = 0;
  for (const world of readdirSync(packs)) {
    for (const file of readdirSync(new URL(`${world}/lessons/`, packs))) {
      const lesson = readLesson(file.replace('.json', ''));
      assert.equal(cleanLesson(lesson, lesson), lesson, lesson.id);
      count += 1;
    }
  }
  assert.equal(count, 150);
});

test('a fixed lesson is used; damaged or unknown ones are not', () => {
  const fixed = { ...l01, title: 'Counting to 20, fixed' };
  assert.equal(cleanLesson(fixed, l01), fixed);

  const broken = [
    null,
    { ...l01, id: 'numeria.l99' },
    { ...l01, worldId: 'letterwood' },
    { ...l01, title: '' },
    { ...l01, goal: undefined },
    { ...l01, format: CONTENT_FORMAT + 1 },
    { ...l01, activities: [] },
    { ...l01, activities: [{ ...l01.activities[0], type: 'pool' }] },
    { ...l01, activities: [{ ...l01.activities[0], id: 'letterwood.l01.a01' }] },
    { ...l01, activities: [l01.activities[0], l01.activities[0]] },
    { ...l01, activities: [{ ...l01.activities[0], prompt: {} }] },
    { ...l01, activities: [{ ...l01.activities[0], answer: 'nope' }] },
  ];
  for (const lesson of broken) assert.equal(cleanLesson(lesson, l01), null);
  assert.equal(cleanLesson(fixed, null), null);
});

test('a download adds the changed lessons and moves the release on', () => {
  const fixed = { ...l01, title: 'Counting to 20, fixed' };
  const saved = { release: 1, lessons: {} };
  const next = applyUpdate(saved, { release: 2, lessons: [fixed] }, bundled);
  assert.deepEqual(next, { release: 2, lessons: { 'numeria.l01': fixed } });

  // A damaged lesson is skipped; the phone keeps what it had.
  const kept = applyUpdate(next, { release: 3, lessons: [{ ...l01, title: '' }] }, bundled);
  assert.deepEqual(kept, { release: 3, lessons: { 'numeria.l01': fixed } });

  // Nothing new.
  assert.deepEqual(applyUpdate(next, { release: 2, lessons: [] }, bundled), next);

  // A server behind the phone sent every lesson: they replace the saved ones.
  assert.deepEqual(applyUpdate(next, { release: 1, lessons: [l01] }, bundled), {
    release: 1,
    lessons: { 'numeria.l01': l01 },
  });

  // Answers the phone can't use change nothing.
  for (const bad of [null, {}, { release: -1, lessons: [] }, { release: 2, lessons: 'x' }]) {
    assert.equal(applyUpdate(next, bad, bundled), null);
  }
});

test('a newer app build drops lessons saved from an older release', () => {
  assert.deepEqual(startingState(undefined, 3), { release: 3, lessons: {} });
  assert.deepEqual(startingState({ release: 2, lessons: { a: 1 } }, 3), {
    release: 3,
    lessons: {},
  });
  assert.deepEqual(startingState({ release: 4, lessons: { a: 1 } }, 3), {
    release: 4,
    lessons: { a: 1 },
  });
});

test('the phone asks again after a while, not on every return', () => {
  const now = 1_000_000_000;
  assert.ok(isDue(0, now));
  assert.ok(!isDue(now - 60_000, now));
  assert.ok(isDue(now - CHECK_AGAIN_MS, now));
});
