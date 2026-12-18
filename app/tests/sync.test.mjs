import test from 'node:test';
import assert from 'node:assert/strict';
import {
  afterFailure,
  lessonResultBody,
  localDateOf,
  newResultId,
  oneAtATime,
  progressFromServer,
  retryDelayMs,
} from '../src/sync/logic.js';
import { EMPTY_PROGRESS } from '../src/lesson/progress.js';

test('result ids look like UUIDs and differ each time', () => {
  const a = newResultId();
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.notEqual(a, newResultId());
});

test('the local date is the phone’s own calendar date', () => {
  assert.equal(localDateOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
  assert.equal(localDateOf(new Date(2027, 11, 31, 0, 1)), '2027-12-31');
});

test('a finished run becomes the lesson-results body, with no rewards in it', () => {
  const body = lessonResultBody({
    id: 'abc12345-0000-4000-8000-000000000000',
    lessonId: 'numeria.l01',
    contentVersion: '0.2.0',
    startedAt: Date.UTC(2027, 0, 5, 10, 0),
    finishedAt: Date.UTC(2027, 0, 5, 10, 6),
    attempts: [
      { activityId: 'numeria.l01.a01', correct: true, tries: 1, hintUsed: false, timeMs: 8000.4 },
      { activityId: 'numeria.l01.a02', correct: false, tries: 3, hintUsed: true, timeMs: 20000 },
      { activityId: 'numeria.l01.a03', skipped: true, timeMs: 10 },
    ],
  });
  assert.deepEqual(body, {
    clientResultId: 'abc12345-0000-4000-8000-000000000000',
    lessonId: 'numeria.l01',
    contentVersion: '0.2.0',
    startedAt: '2027-01-05T10:00:00.000Z',
    finishedAt: '2027-01-05T10:06:00.000Z',
    localDate: localDateOf(Date.UTC(2027, 0, 5, 10, 6)),
    activities: [
      { activityId: 'numeria.l01.a01', correct: true, tries: 1, hintUsed: false, timeMs: 8000 },
      { activityId: 'numeria.l01.a02', correct: false, tries: 3, hintUsed: true, timeMs: 20000 },
      { activityId: 'numeria.l01.a03', skipped: true, timeMs: 10 },
    ],
  });
});

test('connection problems and server hiccups are retried; refusals are dropped', () => {
  for (const status of [0, 401, 408, 429, 500, 503]) {
    assert.equal(afterFailure({ status }), 'retry', String(status));
  }
  for (const status of [400, 403, 404, 409, 413]) {
    assert.equal(afterFailure({ status }), 'drop', String(status));
  }
  assert.equal(afterFailure(new Error('boom')), 'retry');
});

test('retries slow down, up to 10 minutes', () => {
  assert.deepEqual([1, 2, 3, 4].map(retryDelayMs), [15000, 30000, 60000, 120000]);
  assert.equal(retryDelayMs(20), 10 * 60 * 1000);
});

const server = {
  stats: {
    xp: 450,
    level: 4,
    coins: 120,
    totalStars: 11,
    daysPlayed: 3,
    lastDayPlayed: '2027-01-05',
    retrySuccesses: 2,
  },
  lessons: [
    { lessonId: 'numeria.l01', bestStars: 3, completions: 2 },
    { lessonId: 'numeria.l02', bestStars: 2, completions: 1 },
  ],
  quests: [
    { questId: 'numeria.q1', progress: 3, target: 3, completedAt: '2027-01-05T10:06:00.000Z' },
    { questId: 'numeria.q2', progress: 5, target: 15, completedAt: null },
  ],
  achievements: [{ achievementId: 'ach.first-light', unlockedAt: '2027-01-04T09:00:00.000Z' }],
  inventory: { owned: ['item.accessory.hoots-spectacles'], equipped: {} },
};

test('a reinstalled phone gets everything back from the server', () => {
  const p = progressFromServer(server, undefined);
  assert.deepEqual(p, {
    ...EMPTY_PROGRESS,
    xp: 450,
    coins: 120,
    lessons: {
      'numeria.l01': { bestStars: 3, completions: 2 },
      'numeria.l02': { bestStars: 2, completions: 1 },
    },
    // No celebrations for levels reached before, and Hoot doesn't re-offer finished quests.
    celebratedLevel: 4,
    quests: { 'numeria.q1': { completedAt: Date.parse('2027-01-05T10:06:00.000Z') } },
    questsGiven: { 'numeria.q1': true },
    items: ['item.accessory.hoots-spectacles'],
    achievements: { 'ach.first-light': { unlockedAt: Date.parse('2027-01-04T09:00:00.000Z') } },
    daysPlayed: 3,
    lastDayPlayed: '2027-01-05',
    retrySuccesses: 2,
  });
});

test('the server’s copy replaces the device’s, keeping what only the device tracks', () => {
  const local = {
    ...EMPTY_PROGRESS,
    xp: 9999,
    coins: 9999,
    lessons: { 'numeria.l09': { bestStars: 3, completions: 1 } },
    celebratedLevel: 6,
    questsGiven: { 'numeria.q2': true },
  };
  const p = progressFromServer(server, local);
  assert.equal(p.xp, 450);
  assert.equal(p.coins, 120);
  assert.deepEqual(Object.keys(p.lessons), ['numeria.l01', 'numeria.l02']);
  assert.equal(p.celebratedLevel, 6);
  assert.deepEqual(p.questsGiven, { 'numeria.q1': true, 'numeria.q2': true });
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

test('what the child wears comes back from the server too', () => {
  const dressed = {
    ...server,
    inventory: {
      owned: ['item.hat.cap-red', 'item.pet.owl-chick'],
      equipped: {
        hat: 'item.hat.cap-red',
        outfit: null,
        accessory: null,
        pet: 'item.pet.owl-chick',
      },
    },
  };
  const p = progressFromServer(dressed, {
    ...EMPTY_PROGRESS,
    equipped: { hat: 'item.hat.wizard' },
  });
  assert.deepEqual(p.items, ['item.hat.cap-red', 'item.pet.owl-chick']);
  assert.deepEqual(p.equipped, {
    hat: 'item.hat.cap-red',
    outfit: null,
    accessory: null,
    pet: 'item.pet.owl-chick',
  });
});
