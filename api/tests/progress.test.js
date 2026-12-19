'use strict';
const crypto = require('node:crypto');
const request = require('supertest');
const { createApp } = require('../src/app');
const Install = require('../src/models/Install');
const LessonResult = require('../src/models/LessonResult');
const { getLesson, getWorld, WORLDS_NOT_OPEN } = require('../src/config/content');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ RATE_LIMIT_MAX: '10000', INSTALL_RATE_LIMIT_MAX: '10000' }));
const numeria = getWorld('numeria');

const newInstall = () => crypto.randomUUID();
const send = (installId, body) =>
  request(app).post(`/api/v1/installs/${installId}/lesson-results`).send(body);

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
    contentVersion: getWorld(lesson.worldId).version,
    appVersion: '1.0.0',
    startedAt: new Date(finishedAt.getTime() - 5 * 60 * 1000).toISOString(),
    finishedAt: finishedAt.toISOString(),
    localDate: finishedAt.toISOString().slice(0, 10),
    activities: lesson.activityIds.map((activityId, i) =>
      i < right
        ? { activityId, correct: true, tries: 1, hintUsed: false, timeMs: 8000 }
        : { activityId, correct: false, tries: 3, hintUsed: true, timeMs: 20000 },
    ),
    level: 1,
    quests: [],
    badges: [],
    ...extra,
  };
}

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all([Install.deleteMany({}), LessonResult.deleteMany({})]);
});

describe('POST /installs/:installId/lesson-results', () => {
  it('stores a result with stars worked out on the server, and the install', async () => {
    const id = newInstall();
    const res = await send(
      id,
      resultFor('numeria.l01', {
        firstTry: 8,
        level: 2,
        quests: ['numeria.q1'],
        badges: ['ach.first-light'],
      }),
    ).expect(201);
    expect(res.body).toEqual({ saved: true });

    const stored = await LessonResult.findOne({ installId: id }).lean();
    expect(stored).toMatchObject({
      lessonId: 'numeria.l01',
      worldId: 'numeria',
      appVersion: '1.0.0',
      firstTryCorrect: 8,
      stars: 2,
    });
    expect(stored.activities[9]).toMatchObject({ correct: false, revealed: true });

    const install = await Install.findOne({ installId: id }).lean();
    expect(install).toMatchObject({
      appVersion: '1.0.0',
      level: 2,
      quests: ['numeria.q1'],
      badges: ['ach.first-light'],
    });
    expect(install.lessons).toEqual([
      expect.objectContaining({ lessonId: 'numeria.l01', bestStars: 2, completions: 1 }),
    ]);
  });

  it('stores nothing that says who plays', async () => {
    const id = newInstall();
    await send(id, resultFor('numeria.l01')).expect(201);
    const all = JSON.stringify([
      await Install.findOne({ installId: id }).lean(),
      await LessonResult.findOne({ installId: id }).lean(),
    ]);
    for (const field of ['displayName', 'name', 'avatar', 'email', 'device', 'ip']) {
      expect(all).not.toMatch(new RegExp(`"${field}"`, 'i'));
    }
  });

  it('refuses a name, avatar or any other field it does not know', async () => {
    const res = await send(
      newInstall(),
      resultFor('numeria.l01', { displayName: 'Mia', avatarId: 'avatar.fox' }),
    ).expect(400);
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['avatarId', 'displayName']);
    expect(await LessonResult.countDocuments()).toBe(0);
  });

  it('counts a result sent twice once', async () => {
    const id = newInstall();
    const body = resultFor('numeria.l01');
    await send(id, body).expect(201);
    const again = await send(id, body).expect(200);
    expect(again.body).toEqual({ saved: false });
    expect(await LessonResult.countDocuments()).toBe(1);
    const install = await Install.findOne({ installId: id }).lean();
    expect(install.lessons[0].completions).toBe(1);
  });

  it('counts each install once per crystal, keeping the best stars', async () => {
    const id = newInstall();
    await send(id, resultFor('numeria.l01', { firstTry: 5 })).expect(201);
    await send(id, resultFor('numeria.l01', { firstTry: 10 })).expect(201);
    await send(id, resultFor('numeria.l01', { firstTry: 0 })).expect(201);
    await send(newInstall(), resultFor('numeria.l01')).expect(201);

    const install = await Install.findOne({ installId: id }).lean();
    expect(install.lessons).toHaveLength(1);
    expect(install.lessons[0]).toMatchObject({ bestStars: 3, completions: 3 });
    expect(await LessonResult.countDocuments({ installId: id })).toBe(3);
    expect(await Install.countDocuments({ 'lessons.lessonId': 'numeria.l01' })).toBe(2);
  });

  it('takes lessons from every world', async () => {
    const id = newInstall();
    for (const lessonId of ['numeria.l01', 'letterwood.l01', 'sproutspire.l01']) {
      await send(id, resultFor(lessonId)).expect(201);
    }
    const install = await Install.findOne({ installId: id }).lean();
    expect(install.lessons.map((l) => l.lessonId)).toEqual([
      'numeria.l01',
      'letterwood.l01',
      'sproutspire.l01',
    ]);
  });

  it('keeps only quests and badges that exist, and never lowers the level', async () => {
    const id = newInstall();
    await send(
      id,
      resultFor('numeria.l01', {
        level: 4,
        quests: ['numeria.q1', 'numeria.q99'],
        badges: ['ach.first-light', 'ach.made-up'],
      }),
    ).expect(201);
    await send(id, resultFor('numeria.l02', { level: 3, quests: ['numeria.q1'] })).expect(201);

    const install = await Install.findOne({ installId: id }).lean();
    expect(install.level).toBe(4);
    expect(install.quests).toEqual(['numeria.q1']);
    expect(install.badges).toEqual(['ach.first-light']);
  });

  it('keeps the latest app version, even when results arrive out of order', async () => {
    const id = newInstall();
    const now = Date.now();
    await send(
      id,
      resultFor('numeria.l02', { appVersion: '1.1.0', finishedAt: new Date(now) }),
    ).expect(201);
    await send(
      id,
      resultFor('numeria.l01', { appVersion: '1.0.0', finishedAt: new Date(now - 3600e3) }),
    ).expect(201);
    const install = await Install.findOne({ installId: id }).lean();
    expect(install.appVersion).toBe('1.1.0');
    expect(install.firstSeenAt.getTime()).toBe(now - 3600e3);
  });

  it('refuses lessons and activities that are not in the content', async () => {
    const id = newInstall();
    await send(id, resultFor('numeria.l01', { lessonId: 'numeria.l99' })).expect(400);

    const wrongActivities = resultFor('numeria.l01');
    wrongActivities.activities = resultFor('numeria.l02').activities;
    const res = await send(id, wrongActivities).expect(400);
    expect(res.body.error.details[0]).toEqual({
      field: 'activities',
      issue: "the activities don't match this lesson",
    });

    const missing = resultFor('numeria.l01');
    missing.activities.pop();
    await send(id, missing).expect(400);
    expect(await LessonResult.countDocuments()).toBe(0);
  });

  it('refuses impossible answers and times', async () => {
    const id = newInstall();
    const tooManyTries = resultFor('numeria.l01');
    tooManyTries.activities[0].tries = 7;
    await send(id, tooManyTries).expect(400);

    const noAnswer = resultFor('numeria.l01');
    delete noAnswer.activities[0].correct;
    await send(id, noAnswer).expect(400);

    const future = resultFor('numeria.l01', { finishedAt: new Date(Date.now() + 3600e3) });
    await send(id, future).expect(400);

    const old = resultFor('numeria.l01', { finishedAt: new Date(Date.now() - 100 * 86400e3) });
    await send(id, old).expect(400);
    expect(await LessonResult.countDocuments()).toBe(0);
  });

  it('refuses results for a world that is not open yet', async () => {
    WORLDS_NOT_OPEN.add('numeria');
    try {
      await send(newInstall(), resultFor('numeria.l01')).expect(400);
    } finally {
      WORLDS_NOT_OPEN.delete('numeria');
    }
  });

  it('only takes a random install ID', async () => {
    for (const bad of ['mia', '123', 'ffffffff-ffff-ffff-ffff-ffffffffffff']) {
      await send(bad, resultFor('numeria.l01')).expect(400);
    }
    expect(await Install.countDocuments()).toBe(0);
  });

  it('limits how many results one install can send', async () => {
    const limited = createApp(testConfig({ INSTALL_RATE_LIMIT_MAX: '2' }));
    const id = newInstall();
    const post = (installId) =>
      request(limited)
        .post(`/api/v1/installs/${installId}/lesson-results`)
        .send(resultFor('numeria.l01'));
    await post(id).expect(201);
    await post(id).expect(201);
    const res = await post(id).expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    await post(newInstall()).expect(201); // another install is not held back
  });

  it('keeps numeria results valid for the current content version', () => {
    expect(numeria.version).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
