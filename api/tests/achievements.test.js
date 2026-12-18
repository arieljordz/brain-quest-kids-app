'use strict';
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/app');
const Parent = require('../src/models/Parent');
const RefreshToken = require('../src/models/RefreshToken');
const ChildProfile = require('../src/models/ChildProfile');
const PlayerStats = require('../src/models/PlayerStats');
const Inventory = require('../src/models/Inventory');
const Attempt = require('../src/models/Attempt');
const LearningProgress = require('../src/models/LearningProgress');
const QuestProgress = require('../src/models/QuestProgress');
const Achievement = require('../src/models/Achievement');
const { CURRENT_CONSENT_VERSION } = require('../src/config/constants');
const { getLesson, getWorld } = require('../src/config/content');
const { totalXpForLevel } = require('../../shared/levels');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ AUTH_RATE_LIMIT_MAX: '1000', RATE_LIMIT_MAX: '10000' }));
const numeria = getWorld('numeria');

let n = 0;
async function newParentWithChild() {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Parent',
      email: `badges${++n}@example.com`,
      password: 'lantern-crystal-42',
      isAdultConfirmed: true,
      consentVersion: CURRENT_CONSENT_VERSION,
    })
    .expect(201);
  const token = res.body.accessToken;
  const as = (method, path) =>
    request(app)[method](`/api/v1${path}`).set('Authorization', `Bearer ${token}`);
  const child = await as('post', '/children')
    .send({ displayName: 'Mia', avatarId: 'avatar.fox', grade: 1 })
    .expect(201);
  const childId = child.body.child.id;
  return {
    childId,
    oid: new mongoose.Types.ObjectId(childId),
    progress: () => as('get', `/children/${childId}/progress`).expect(200),
    send: (body) => as('post', `/children/${childId}/lesson-results`).send(body).expect(200),
  };
}

/**
 * A lesson result as the app sends it: `firstTry` activities right on the first try; then
 * `thirdTry` right on the third try; the rest wrong.
 */
function resultFor(lessonId, { firstTry, thirdTry = 0, localDate } = {}) {
  const lesson = getLesson(lessonId);
  const right = firstTry ?? lesson.activityIds.length;
  const finishedAt = new Date();
  return {
    clientResultId: crypto.randomUUID(),
    lessonId,
    contentVersion: numeria.version,
    startedAt: new Date(finishedAt.getTime() - 5 * 60 * 1000).toISOString(),
    finishedAt: finishedAt.toISOString(),
    localDate: localDate ?? finishedAt.toISOString().slice(0, 10),
    activities: lesson.activityIds.map((activityId, i) => {
      if (i < right) return { activityId, correct: true, tries: 1, hintUsed: false, timeMs: 8000 };
      if (i < right + thirdTry) {
        return { activityId, correct: true, tries: 3, hintUsed: true, timeMs: 15000 };
      }
      return { activityId, correct: false, tries: 3, hintUsed: true, timeMs: 20000 };
    }),
  };
}

const badgesOf = async (p) =>
  (await p.progress()).body.achievements.map((a) => a.achievementId).sort();

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all(
    [
      Parent,
      RefreshToken,
      ChildProfile,
      PlayerStats,
      Inventory,
      Attempt,
      LearningProgress,
      QuestProgress,
      Achievement,
    ].map((m) => m.deleteMany({})),
  );
});

describe('achievements', () => {
  it('unlock exactly once, with their coins once', async () => {
    const p = await newParentWithChild();
    const first = await p.send(resultFor('numeria.l01'));
    expect(first.body.achievementsUnlocked).toEqual(['ach.first-light', 'ach.shining-star']);
    const coins = first.body.progress.stats.coins;

    const replay = await p.send(resultFor('numeria.l01', { firstTry: 0 }));
    expect(replay.body.achievementsUnlocked).toEqual([]);
    // A replay with no first-try answers: 10 XP and 2 coins for replaying, no badge coins.
    expect(replay.body.progress.stats.coins).toBe(coins + 2);
    expect(await Achievement.countDocuments({ childId: p.oid })).toBe(2);
  });

  it('a lesson with fewer than 3 stars gives First Light only', async () => {
    const p = await newParentWithChild();
    const res = await p.send(resultFor('numeria.l01', { firstTry: 5 }));
    expect(res.body.achievementsUnlocked).toEqual(['ach.first-light']);
  });

  it('Never Give Up: an answer right on the third try', async () => {
    const p = await newParentWithChild();
    const res = await p.send(resultFor('numeria.l01', { firstTry: 8, thirdTry: 1 }));
    expect(res.body.achievementsUnlocked).toContain('ach.never-give-up');
    expect(res.body.progress.stats.retrySuccesses).toBe(1);
  });

  it('Three-Day Quester: three different days, not three lessons in one day', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01', { localDate: '2026-12-01' }));
    const sameDay = await p.send(resultFor('numeria.l02', { localDate: '2026-12-01' }));
    expect(sameDay.body.achievementsUnlocked).not.toContain('ach.three-day-quester');
    await p.send(resultFor('numeria.l02', { localDate: '2026-12-02' }));
    const third = await p.send(resultFor('numeria.l03', { localDate: '2026-12-05' }));
    expect(third.body.achievementsUnlocked).toContain('ach.three-day-quester');
    expect(third.body.progress.stats.lastDayPlayed).toBe('2026-12-05');
  });

  it('Explorer: a lesson in both worlds', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01'));
    const res = await p.send(resultFor('letterwood.l01'));
    expect(res.body.achievementsUnlocked).toContain('ach.explorer');
  });

  it('Level 5 unlocks on the lesson that reaches it', async () => {
    const p = await newParentWithChild();
    // Just short of level 5; a perfect first lesson gives 120 XP.
    await PlayerStats.updateOne({ childId: p.oid }, { $set: { xp: totalXpForLevel(5) - 50 } });
    const res = await p.send(resultFor('numeria.l01'));
    expect(res.body.progress.stats.level).toBe(5);
    expect(res.body.achievementsUnlocked).toContain('ach.level-5');
    expect(res.body.achievementsUnlocked).not.toContain('ach.level-10');
  });

  it('badges earned before badges existed unlock on the next lesson', async () => {
    const p = await newParentWithChild();
    // Played before 4.3: lessons and attempts (one answer right on the third try), no badges,
    // no stored retry count.
    await p.send(resultFor('numeria.l01', { firstTry: 9, thirdTry: 1 }));
    await p.send(resultFor('numeria.l02'));
    await Achievement.deleteMany({ childId: p.oid });
    await PlayerStats.updateOne({ childId: p.oid }, { $unset: { retrySuccesses: 1 } });
    expect((await p.progress()).body.stats.retrySuccesses).toBe(1); // worked out from attempts
    const before = (await p.progress()).body.stats.coins;

    const next = await p.send(resultFor('numeria.l03', { firstTry: 0 }));
    expect(next.body.achievementsUnlocked).toEqual([
      'ach.first-light',
      'ach.shining-star',
      'ach.never-give-up',
    ]);
    // l03 with no first-try answers: 15 coins, Light the Counting Caves (30), three badges (75).
    expect(next.body.progress.stats.coins).toBe(before + 15 + 30 + 75);
    expect(next.body.progress.stats.retrySuccesses).toBe(1);
  });

  it('come back with the progress after a reinstall', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01'));
    expect(await badgesOf(p)).toEqual(['ach.first-light', 'ach.shining-star']);
  });
});
