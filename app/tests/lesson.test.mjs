import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { attemptOf, lessonResults, progressOf, recordAttempt } from '../src/lesson/logic.js';

const lesson = JSON.parse(
  readFileSync(
    new URL('../../content/sample/packs/numeria/lessons/numeria.l01.json', import.meta.url),
  ),
);
const ids = lesson.activities.map((a) => a.id);
const start = { index: 0, attempts: [], activityStartedAt: 1000, finished: false };
const right = (id) => ({
  activityId: id,
  correct: true,
  tries: 1,
  hintShown: false,
  revealed: false,
});

test('an attempt keeps what the SRS asks for', () => {
  assert.deepEqual(
    attemptOf({ activityId: 'x', correct: false, tries: 3, hintShown: true, revealed: true }, 4200),
    { activityId: 'x', correct: false, tries: 3, hintUsed: true, timeMs: 4200 },
  );
  assert.deepEqual(attemptOf({ activityId: 'y', skipped: true }, 900), {
    activityId: 'y',
    skipped: true,
    timeMs: 900,
  });
});

test('recording moves to the next activity and times it', () => {
  const s = recordAttempt(start, lesson, right(ids[0]), 6000);
  assert.equal(s.index, 1);
  assert.equal(s.attempts.length, 1);
  assert.equal(s.attempts[0].timeMs, 5000);
  assert.equal(s.activityStartedAt, 6000);
  assert.equal(s.finished, false);
});

test('a second Next tap for the same activity is not recorded twice', () => {
  const once = recordAttempt(start, lesson, right(ids[0]), 2000);
  const twice = recordAttempt(once, lesson, right(ids[0]), 2100);
  assert.equal(twice, once);
});

test('a sample lesson plays from start to finish, and a perfect run is 3 stars', () => {
  let s = start;
  for (const id of ids) s = recordAttempt(s, lesson, right(id), s.activityStartedAt + 3000);
  assert.equal(s.finished, true);
  assert.equal(s.attempts.length, ids.length);
  assert.deepEqual(lessonResults(s.attempts), {
    total: ids.length,
    firstTry: ids.length,
    correct: ids.length,
    stars: 3,
  });
  // Nothing more is recorded once the lesson is over.
  assert.equal(recordAttempt(s, lesson, right(ids[0]), 0), s);
});

test('mistakes lower the stars but finishing always earns one', () => {
  let s = start;
  for (const id of ids) {
    s = recordAttempt(s, lesson, { activityId: id, correct: false, tries: 3, hintShown: true }, 0);
  }
  assert.equal(lessonResults(s.attempts).stars, 1);
  assert.equal(lessonResults(s.attempts).firstTry, 0);
});

test('progress runs from 0 to 1', () => {
  assert.equal(progressOf(0, 8), 0);
  assert.equal(progressOf(4, 8), 0.5);
  assert.equal(progressOf(9, 8), 1);
  assert.equal(progressOf(0, 0), 0);
});
