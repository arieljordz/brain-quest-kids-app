'use strict';
const crypto = require('node:crypto');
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
const { getLesson, getWorld, WORLDS_NOT_OPEN } = require('../src/config/content');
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
      email: `progress${++n}@example.com`,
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
    as,
    progress: (id = childId) => as('get', `/children/${id}/progress`),
    send: (body, id = childId) => as('post', `/children/${id}/lesson-results`).send(body),
  };
}

/**
 * A lesson result as the app sends it. `firstTry` activities are right on the first try, the
 * rest wrong (answer shown).
 */
function resultFor(lessonId, { firstTry, finishedAt = new Date(), ...extra } = {}) {
  const lesson = getLesson(lessonId);
  const right = firstTry ?? lesson.activityIds.length;
  return {
    clientResultId: crypto.randomUUID(),
    lessonId,
    contentVersion: numeria.version,
    startedAt: new Date(finishedAt.getTime() - 5 * 60 * 1000).toISOString(),
    finishedAt: finishedAt.toISOString(),
    localDate: finishedAt.toISOString().slice(0, 10),
    activities: lesson.activityIds.map((activityId, i) =>
      i < right
        ? { activityId, correct: true, tries: 1, hintUsed: false, timeMs: 8000 }
        : { activityId, correct: false, tries: 3, hintUsed: true, timeMs: 20000 },
    ),
    ...extra,
  };
}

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
    ].map((m) => m.deleteMany({})),
  );
});

describe('GET /children/:id/progress', () => {
  it('is empty for a new child', async () => {
    const p = await newParentWithChild();
    const res = await p.progress().expect(200);
    expect(res.body).toEqual({
      stats: {
        xp: 0,
        level: 1,
        coins: 0,
        totalStars: 0,
        daysPlayed: 0,
        lastDayPlayed: null,
        retrySuccesses: 0,
      },
      lessons: [],
      quests: [],
      achievements: [],
      inventory: {
        owned: [],
        equipped: { hat: null, outfit: null, accessory: null, pet: null },
      },
    });
  });

  it("is a 404 for someone else's child", async () => {
    const a = await newParentWithChild();
    const b = await newParentWithChild();
    expect((await a.progress(b.childId)).status).toBe(404);
    expect((await a.send(resultFor('numeria.l01'), b.childId)).status).toBe(404);
  });

  it('needs a login', async () => {
    const p = await newParentWithChild();
    const res = await request(app).get(`/api/v1/children/${p.childId}/progress`);
    expect(res.status).toBe(401);
  });
});

describe('POST /children/:id/lesson-results', () => {
  it('works out stars and rewards on the server', async () => {
    const p = await newParentWithChild();
    const res = await p.send(resultFor('numeria.l01')).expect(200);

    // 10 first-try answers (10 XP + 1 coin each), first completion (20 XP + 10 coins),
    // 3 new stars (5 coins each).
    expect(res.body.result).toEqual({
      stars: 3,
      firstTryCorrect: 10,
      rewards: { xp: 120, coins: 35 },
    });
    expect(res.body.levelUp).toEqual({ from: 1, to: 2 });
    expect(res.body.questsCompleted).toEqual([]);
    // A first lesson with 3 stars: First Light and Shining Star, 25 coins each.
    expect(res.body.achievementsUnlocked).toEqual(['ach.first-light', 'ach.shining-star']);
    expect(res.body.progress.stats).toEqual({
      xp: 120,
      level: 2,
      coins: 35 + 50,
      totalStars: 3,
      daysPlayed: 1,
      lastDayPlayed: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      retrySuccesses: 0,
    });
    expect(res.body.progress.achievements).toEqual([
      { achievementId: 'ach.first-light', unlockedAt: expect.any(String) },
      { achievementId: 'ach.shining-star', unlockedAt: expect.any(String) },
    ]);
    expect(res.body.progress.lessons).toEqual([
      { lessonId: 'numeria.l01', bestStars: 3, completions: 1 },
    ]);
    // Quest progress for the world, ready for the quest log.
    expect(res.body.progress.quests).toEqual([
      { questId: 'numeria.q1', progress: 1, target: 3, completedAt: null },
      { questId: 'numeria.q2', progress: 3, target: 15, completedAt: null },
      { questId: 'numeria.q3', progress: 1, target: 10, completedAt: null },
    ]);

    const attempt = await Attempt.findOne({ childId: p.childId }).lean();
    expect(attempt).toMatchObject({ lessonId: 'numeria.l01', stars: 3, firstTryCorrect: 10 });
    expect(attempt.durationMs).toBe(10 * 8000);
  });

  it('gives a replay the replay reward and keeps the best stars', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01')).expect(200);
    const res = await p.send(resultFor('numeria.l01', { firstTry: 5 })).expect(200);

    // 5 first-try (50 XP, 5 coins) + 5 revealed (2 XP each) + replay (10 XP, 2 coins), no new stars.
    expect(res.body.result).toEqual({
      stars: 1,
      firstTryCorrect: 5,
      rewards: { xp: 70, coins: 7 },
    });
    expect(res.body.progress.lessons).toEqual([
      { lessonId: 'numeria.l01', bestStars: 3, completions: 2 },
    ]);
    expect(res.body.achievementsUnlocked).toEqual([]);
    expect(res.body.progress.stats).toMatchObject({ xp: 190, coins: 42 + 50, totalStars: 3 });
  });

  it('sending the same result twice gives its rewards once', async () => {
    const p = await newParentWithChild();
    const result = resultFor('numeria.l01');
    const first = await p.send(result).expect(200);
    const second = await p.send(result).expect(200);

    expect(second.body).toEqual(first.body);
    expect(second.body.progress.stats).toMatchObject({ xp: 120, coins: 35 + 50 });
    expect(await Achievement.countDocuments({ childId: p.childId })).toBe(2);
    expect(await Attempt.countDocuments({ childId: p.childId })).toBe(1);
    expect((await LearningProgress.findOne({ childId: p.childId })).completions).toBe(1);
  });

  it('two copies of a result sent at the same time are saved once', async () => {
    const p = await newParentWithChild();
    const result = resultFor('numeria.l01');
    const [a, b] = await Promise.all([p.send(result), p.send(result)]);

    expect([a.status, b.status]).toEqual([200, 200]);
    expect(await Attempt.countDocuments({ childId: p.childId })).toBe(1);
    expect((await p.progress()).body.stats).toMatchObject({ xp: 120, coins: 35 + 50 });
    expect(await Achievement.countDocuments({ childId: p.childId })).toBe(2);
  });

  it('never takes rewards or stars from the app', async () => {
    const p = await newParentWithChild();
    const res = await p.send({ ...resultFor('numeria.l01'), rewards: { xp: 99999, coins: 99999 } });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toContainEqual({ field: 'rewards', issue: 'unknown field' });
  });

  it.each([['an unknown lesson', { lessonId: 'numeria.l99' }, 'lessonId']])(
    'rejects %s',
    async (_name, change, field) => {
      const p = await newParentWithChild();
      const res = await p.send({ ...resultFor('numeria.l01'), ...change });
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe(field);
    },
  );

  it("rejects activities that don't match the lesson", async () => {
    const p = await newParentWithChild();
    const result = resultFor('numeria.l01');

    const missing = { ...result, activities: result.activities.slice(1) };
    const reordered = { ...result, activities: [...result.activities].reverse() };
    const other = resultFor('numeria.l02', { clientResultId: result.clientResultId });
    for (const body of [missing, reordered, { ...other, lessonId: 'numeria.l01' }]) {
      const res = await p.send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe('activities');
    }
  });

  it('rejects a correct answer with no tries, and tries outside 1–3', async () => {
    const p = await newParentWithChild();
    const result = resultFor('numeria.l01');
    const noTries = structuredClone(result);
    delete noTries.activities[0].tries;
    expect((await p.send(noTries)).body.error.details[0].field).toBe('activities.0.tries');

    const tooMany = structuredClone(result);
    tooMany.activities[0].tries = 4;
    expect((await p.send(tooMany)).status).toBe(400);
  });

  it('takes results up to 30 days old, but not older and not from the future', async () => {
    const p = await newParentWithChild();
    const day = 24 * 60 * 60 * 1000;
    const old = await p.send(
      resultFor('numeria.l01', { finishedAt: new Date(Date.now() - 29 * day) }),
    );
    expect(old.status).toBe(200);

    const tooOld = await p.send(
      resultFor('numeria.l01', { finishedAt: new Date(Date.now() - 31 * day) }),
    );
    expect(tooOld.status).toBe(400);
    expect(tooOld.body.error.details[0]).toEqual({
      field: 'finishedAt',
      issue: 'is more than 30 days ago',
    });

    const future = await p.send(
      resultFor('numeria.l01', { finishedAt: new Date(Date.now() + 60 * 60 * 1000) }),
    );
    expect(future.status).toBe(400);
  });

  it('counts skipped activities neither way', async () => {
    const p = await newParentWithChild();
    const result = resultFor('numeria.l01');
    result.activities[9] = {
      activityId: result.activities[9].activityId,
      skipped: true,
      timeMs: 0,
    };
    const res = await p.send(result).expect(200);
    expect(res.body.result).toMatchObject({ stars: 3, firstTryCorrect: 9 });
  });

  it('completes a quest once, with its reward, and never again on replays', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01')).expect(200);
    await p.send(resultFor('numeria.l02')).expect(200);
    const third = await p.send(resultFor('numeria.l03', { firstTry: 0 })).expect(200);

    // l03 with no first-try answers: 10 revealed (20 XP), first time (20 XP, 10 coins), 1 new star.
    expect(third.body.result.rewards).toEqual({ xp: 40, coins: 15 });
    expect(third.body.questsCompleted).toEqual([
      { questId: 'numeria.q1', rewards: { xp: 50, coins: 30 } },
    ]);
    const before = third.body.progress.stats;
    expect(third.body.progress.quests[0]).toMatchObject({
      questId: 'numeria.q1',
      progress: 3,
      target: 3,
      completedAt: expect.any(String),
    });

    const replay = await p.send(resultFor('numeria.l03', { firstTry: 0 })).expect(200);
    expect(replay.body.questsCompleted).toEqual([]);
    expect(replay.body.progress.stats.xp).toBe(before.xp + replay.body.result.rewards.xp);
  });

  it("takes Letterwood's lessons, and finishing them all gives Scribble's quill", async () => {
    const letterwood = getWorld('letterwood');
    expect(letterwood.lessonIds).toHaveLength(10);
    const p = await newParentWithChild();
    const done = [];
    let last;
    for (const lessonId of letterwood.lessonIds) {
      last = await p.send(resultFor(lessonId)).expect(200);
      done.push(...last.body.questsCompleted.map((q) => q.questId));
    }
    expect(done).toEqual(['letterwood.q1', 'letterwood.q2', 'letterwood.q3']);
    expect(last.body.questsCompleted[0].itemId).toBe('item.accessory.scribbles-quill');
    expect(last.body.progress.inventory.owned).toEqual(['item.accessory.scribbles-quill']);
    expect(last.body.progress.stats).toMatchObject({ totalStars: 30, xp: 10 * 120 + 3 * 50 });
  });

  it("takes Sproutspire's lessons: Bramble's quests, his magnifying glass and the hero badge", async () => {
    const sproutspire = getWorld('sproutspire');
    expect(sproutspire.lessonIds).toHaveLength(10);
    const p = await newParentWithChild();
    const done = [];
    let last;
    for (const lessonId of sproutspire.lessonIds) {
      last = await p.send(resultFor(lessonId)).expect(200);
      done.push(...last.body.questsCompleted.map((q) => q.questId));
    }
    expect(done).toEqual(['sproutspire.q1', 'sproutspire.q2', 'sproutspire.q3']);
    expect(last.body.questsCompleted[0].itemId).toBe('item.accessory.brambles-magnifier');
    expect(last.body.progress.inventory.owned).toEqual(['item.accessory.brambles-magnifier']);
    expect(last.body.achievementsUnlocked).toContain('ach.sproutspire-hero');
    expect(last.body.progress.stats).toMatchObject({ totalStars: 30, xp: 10 * 120 + 3 * 50 });
  });

  it('rejects a lesson whose world is not open yet', async () => {
    WORLDS_NOT_OPEN.add('letterwood');
    try {
      const p = await newParentWithChild();
      const res = await p.send(resultFor('letterwood.l01'));
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe('lessonId');
    } finally {
      WORLDS_NOT_OPEN.delete('letterwood');
    }
  });

  it('finishing every Numeria lesson completes Master of Numeria and gives the spectacles', async () => {
    const p = await newParentWithChild();
    let last;
    for (const lessonId of numeria.lessonIds) {
      last = await p.send(resultFor(lessonId)).expect(200);
    }
    expect(last.body.questsCompleted.map((q) => q.questId)).toEqual(['numeria.q3']);
    expect(last.body.questsCompleted[0].itemId).toBe('item.accessory.hoots-spectacles');
    expect(last.body.progress.inventory.owned).toEqual(['item.accessory.hoots-spectacles']);
    expect(last.body.progress.quests.every((q) => q.completedAt)).toBe(true);

    // 10 perfect lessons (120 XP, 35 coins each), three quests (50 XP, 30 coins each) and the
    // badges on the way (25 coins each), Numeria Hero last.
    const badges = last.body.progress.achievements.map((a) => a.achievementId);
    expect(badges).toEqual(
      expect.arrayContaining([
        'ach.first-light',
        'ach.shining-star',
        'ach.perfect-five',
        'ach.star-collector',
        'ach.numeria-hero',
      ]),
    );
    expect(last.body.achievementsUnlocked).toContain('ach.numeria-hero');
    expect(last.body.progress.stats).toMatchObject({
      xp: 10 * 120 + 3 * 50,
      coins: 10 * 35 + 3 * 30 + 25 * badges.length,
      totalStars: 30,
    });

    // Playing again doesn't give the item twice.
    await p.send(resultFor('numeria.l10')).expect(200);
    const inv = await Inventory.findOne({ childId: p.childId }).lean();
    expect(inv.owned).toHaveLength(1);
  });

  it('counts each local date played once', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01', { localDate: '2026-12-01' })).expect(200);
    await p.send(resultFor('numeria.l01', { localDate: '2026-12-01' })).expect(200);
    const res = await p.send(resultFor('numeria.l01', { localDate: '2026-12-02' })).expect(200);
    expect(res.body.progress.stats.daysPlayed).toBe(2);
  });

  it('deleting the child deletes their progress too', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01')).expect(200);
    await p.as('delete', `/children/${p.childId}`).expect(204);
    for (const Model of [
      Attempt,
      LearningProgress,
      QuestProgress,
      PlayerStats,
      Inventory,
      Achievement,
    ]) {
      expect(await Model.countDocuments({ childId: p.childId })).toBe(0);
    }
  });
});
