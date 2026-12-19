import test from 'node:test';
import assert from 'node:assert/strict';
import {
  afterFailure,
  lessonResultBody,
  localDateOf,
  newResultId,
  oneAtATime,
  retryDelayMs,
} from '../src/sync/logic.js';

test('result ids look like UUIDs and differ each time', () => {
  const a = newResultId();
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.notEqual(a, newResultId());
});

test('the local date is the phone’s own calendar date', () => {
  assert.equal(localDateOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  assert.equal(localDateOf(new Date(2027, 11, 31, 0, 1)), '2027-12-31');
});

test('a finished run becomes the lesson-results body: no name, avatar or rewards in it', () => {
  const body = lessonResultBody({
    id: 'abc12345-0000-4000-8000-000000000000',
    lessonId: 'numeria.l01',
    contentVersion: '0.2.0',
    appVersion: '1.0.0',
    startedAt: Date.UTC(2027, 0, 5, 10, 0),
    finishedAt: Date.UTC(2027, 0, 5, 10, 6),
    attempts: [
      { activityId: 'numeria.l01.a01', correct: true, tries: 1, hintUsed: false, timeMs: 8000.4 },
      { activityId: 'numeria.l01.a02', correct: false, tries: 3, hintUsed: true, timeMs: 20000 },
      { activityId: 'numeria.l01.a03', skipped: true, timeMs: 10 },
    ],
    progress: {
      xp: 260,
      quests: { 'numeria.q1': { completedAt: 1 } },
      achievements: { 'ach.first-light': { unlockedAt: 1 } },
    },
  });
  assert.deepEqual(body, {
    clientResultId: 'abc12345-0000-4000-8000-000000000000',
    lessonId: 'numeria.l01',
    contentVersion: '0.2.0',
    appVersion: '1.0.0',
    startedAt: '2027-01-05T10:00:00.000Z',
    finishedAt: '2027-01-05T10:06:00.000Z',
    localDate: localDateOf(Date.UTC(2027, 0, 5, 10, 6)),
    activities: [
      { activityId: 'numeria.l01.a01', correct: true, tries: 1, hintUsed: false, timeMs: 8000 },
      { activityId: 'numeria.l01.a02', correct: false, tries: 3, hintUsed: true, timeMs: 20000 },
      { activityId: 'numeria.l01.a03', skipped: true, timeMs: 10 },
    ],
    level: 3,
    quests: ['numeria.q1'],
    badges: ['ach.first-light'],
  });
});

test('connection problems and server hiccups are retried; refusals are dropped', () => {
  for (const status of [0, 408, 429, 500, 503]) {
    assert.equal(afterFailure({ status }), 'retry', String(status));
  }
  for (const status of [400, 401, 403, 404, 409, 413]) {
    assert.equal(afterFailure({ status }), 'drop', String(status));
  }
  assert.equal(afterFailure(new Error('boom')), 'retry');
});

test('retries slow down, up to 10 minutes', () => {
  assert.deepEqual([1, 2, 3, 4].map(retryDelayMs), [15000, 30000, 60000, 120000]);
  assert.equal(retryDelayMs(20), 10 * 60 * 1000);
});

test('one run at a time, and a run with nothing to do never blocks the next one', async () => {
  let runs = 0;
  let release;
  const slow = oneAtATime(() => {
    runs += 1;
    return new Promise((resolve) => (release = resolve));
  });
  const a = slow();
  const b = slow();
  assert.equal(a, b);
  await Promise.resolve();
  release();
  await a;
  assert.equal(runs, 1);

  // A run that returns straight away (nothing queued) must not leave the slot taken.
  let quick = 0;
  const instant = oneAtATime(() => {
    quick += 1;
  });
  await instant();
  await instant();
  await instant();
  assert.equal(quick, 3);
});
