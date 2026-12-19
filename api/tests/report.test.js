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
const { getLesson, getWorld, skillTagsOf } = require('../src/config/content');
const { localDateIn } = require('../src/services/reportService');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ AUTH_RATE_LIMIT_MAX: '1000', RATE_LIMIT_MAX: '10000' }));
const numeria = getWorld('numeria');
const DAY = 24 * 60 * 60 * 1000;

let n = 0;
async function newParentWithChild() {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Parent',
      email: `report${++n}@example.com`,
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
    report: (query = '', id = childId) => as('get', `/children/${id}/report${query}`),
    send: (body) => as('post', `/children/${childId}/lesson-results`).send(body).expect(200),
  };
}

/** A lesson result: `firstTry` activities right first time, the rest wrong; 1 minute each. */
function resultFor(lessonId, { firstTry, finishedAt = new Date() } = {}) {
  const lesson = getLesson(lessonId);
  const right = firstTry ?? lesson.activityIds.length;
  return {
    clientResultId: crypto.randomUUID(),
    lessonId,
    contentVersion: numeria.version,
    startedAt: new Date(finishedAt.getTime() - 10 * 60 * 1000).toISOString(),
    finishedAt: finishedAt.toISOString(),
    localDate: finishedAt.toISOString().slice(0, 10),
    activities: lesson.activityIds.map((activityId, i) =>
      i < right
        ? { activityId, correct: true, tries: 1, hintUsed: false, timeMs: 60000 }
        : { activityId, correct: false, tries: 3, hintUsed: true, timeMs: 60000 },
    ),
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
      Achievement,
    ].map((m) => m.deleteMany({})),
  );
});

describe('GET /children/:id/report', () => {
  it('is empty for a child who hasn’t played', async () => {
    const p = await newParentWithChild();
    const res = await p.report().expect(200);
    expect(res.body.summary).toEqual({
      level: 1,
      lessonsCompleted: 0,
      totalStars: 0,
      minutesThisWeek: 0,
      lessonsThisWeek: 0,
      firstTryAccuracy: null,
      answered: 0,
    });
    expect(res.body.worlds).toHaveLength(3);
    expect(res.body.worlds).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ worldId: 'numeria', lessonsCompleted: 0, lessonsTotal: 10 }),
        expect.objectContaining({ worldId: 'letterwood', lessonsCompleted: 0, lessonsTotal: 10 }),
        expect.objectContaining({ worldId: 'sproutspire', lessonsCompleted: 0, lessonsTotal: 10 }),
      ]),
    );
    expect(res.body.skills).toEqual({ strongest: [], needsPractice: [] });
    expect(res.body.recent).toEqual([]);
  });

  it('matches what the child played', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01', { finishedAt: new Date(Date.now() - 2 * DAY) }));
    await p.send(resultFor('numeria.l02', { firstTry: 5, finishedAt: new Date(Date.now() - DAY) }));
    await p.send(resultFor('letterwood.l01', { firstTry: 0 }));
    // Played 10 days ago: counts for lessons and accuracy, not for this week.
    await p.send(resultFor('numeria.l03', { finishedAt: new Date(Date.now() - 10 * DAY) }));

    const res = await p.report().expect(200);
    const { summary } = res.body;
    expect(summary.lessonsCompleted).toBe(4);
    expect(summary.lessonsThisWeek).toBe(3);
    expect(summary.minutesThisWeek).toBe(30); // 3 lessons × 10 activities × 1 minute
    expect(summary.answered).toBe(40);
    expect(summary.firstTryAccuracy).toBeCloseTo((10 + 5 + 0 + 10) / 40);

    const numeriaRow = res.body.worlds.find((w) => w.worldId === 'numeria');
    expect(numeriaRow).toMatchObject({ lessonsCompleted: 3, lessonsTotal: 10, starsTotal: 30 });
    expect(numeriaRow.firstTryAccuracy).toBeCloseTo(25 / 30);
    const letterwoodRow = res.body.worlds.find((w) => w.worldId === 'letterwood');
    expect(letterwoodRow).toMatchObject({ lessonsCompleted: 1, stars: 1, firstTryAccuracy: 0 });
    expect(summary.totalStars).toBe(numeriaRow.stars + letterwoodRow.stars);

    // Newest first.
    expect(res.body.recent.map((r) => r.lessonId)).toEqual([
      'letterwood.l01',
      'numeria.l02',
      'numeria.l01',
      'numeria.l03',
    ]);
    expect(res.body.recent[0]).toMatchObject({ stars: 1, minutes: 10, firstTryAccuracy: 0 });
  });

  it('lists the strongest skills and the ones to practise, with their names', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01')); // all right first time
    await p.send(resultFor('letterwood.l01', { firstTry: 0 })); // all wrong

    const { skills } = (await p.report().expect(200)).body;
    expect(skills.strongest.length).toBeGreaterThan(0);
    expect(skills.needsPractice.length).toBeGreaterThan(0);
    for (const s of skills.strongest) {
      expect(s.tag.startsWith('math.')).toBe(true);
      expect(s.accuracy).toBe(1);
      expect(s.answered).toBeGreaterThanOrEqual(5);
    }
    for (const s of skills.needsPractice) {
      expect(s.tag.startsWith('english.')).toBe(true);
      expect(s.accuracy).toBe(0);
    }
    expect(skills.strongest[0].name).toBe('Counting to 20');
    expect(skills.needsPractice.every((s) => s.name && s.name !== s.tag)).toBe(true);

    // Each listed skill really has that many answers in what was played.
    const tagged = getLesson('numeria.l01').activityIds.filter((id) =>
      skillTagsOf(id).includes(skills.strongest[0].tag),
    );
    expect(skills.strongest[0].answered).toBe(tagged.length);
  });

  it('counts this week in the parent’s time zone', async () => {
    const p = await newParentWithChild();
    await p.send(resultFor('numeria.l01'));
    const res = await p.report('?tz=Asia/Manila').expect(200);
    expect(res.body.week.timeZone).toBe('Asia/Manila');
    expect(res.body.week.to).toBe(localDateIn(new Date(), 'Asia/Manila'));

    // The same moment can be different days in different places.
    const moment = new Date('2027-01-05T20:00:00Z');
    expect(localDateIn(moment, 'Asia/Manila')).toBe('2027-01-06');
    expect(localDateIn(moment, 'America/New_York')).toBe('2027-01-05');
  });

  it('rejects an unknown time zone or other query fields', async () => {
    const p = await newParentWithChild();
    const bad = await p.report('?tz=Mars/Olympus').expect(400);
    expect(bad.body.error.details[0].field).toBe('tz');
    await p.report('?days=30').expect(400);
  });

  it("is a 404 for someone else's child, and needs a login", async () => {
    const a = await newParentWithChild();
    const b = await newParentWithChild();
    await a.report('', b.childId).expect(404);
    await request(app).get(`/api/v1/children/${a.childId}/report`).expect(401);
  });
});
