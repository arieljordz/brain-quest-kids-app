'use strict';
const crypto = require('node:crypto');
const request = require('supertest');
const { createApp } = require('../src/app');
const Install = require('../src/models/Install');
const LessonResult = require('../src/models/LessonResult');
const Total = require('../src/models/Total');
const { getLesson } = require('../src/config/content');
const { removeOldInstalls, KEEP_MS } = require('../src/services/cleanupService');
const { clearGroupNumbers, getGroupNumbers } = require('../src/services/statsService');
const { getDashboard } = require('../src/services/dashboardService');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const PASSWORD = 'owner-dash-pass-1';
const app = createApp(
  testConfig({
    RATE_LIMIT_MAX: '10000',
    DASHBOARD_PASSWORD: PASSWORD,
    DASHBOARD_RATE_LIMIT_MAX: '100',
  }),
);
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const basic = (password, user = 'owner') =>
  `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`;

/** An install that lit `lessons` (ids), last played `daysAgo` days ago. */
async function makeInstall({
  lessons = ['numeria.l01'],
  daysAgo = 1,
  quests = [],
  badges = [],
  appVersion = '1.0.0',
} = {}) {
  const at = new Date(NOW - daysAgo * DAY);
  const install = await Install.create({
    installId: crypto.randomUUID(),
    firstSeenAt: at,
    lastPlayedAt: at,
    appVersion,
    level: 2,
    lessons: lessons.map((lessonId) => ({
      lessonId,
      bestStars: 3,
      completions: 2,
      firstCompletedAt: at,
    })),
    quests,
    badges,
  });
  for (const lessonId of lessons) {
    const lesson = getLesson(lessonId);
    await LessonResult.create({
      installId: install.installId,
      clientResultId: crypto.randomUUID(),
      lessonId,
      worldId: lesson.worldId,
      contentVersion: '1.0.0',
      appVersion,
      startedAt: new Date(at.getTime() - 6 * 60000),
      finishedAt: at,
      localDate: at.toISOString().slice(0, 10),
      durationMs: 6 * 60000,
      // The first activity is always missed first time, the rest right.
      activities: lesson.activityIds.map((activityId, i) => ({
        activityId,
        correct: i > 0,
        tries: i > 0 ? 1 : 3,
        revealed: i === 0,
        timeMs: 8000,
      })),
      firstTryCorrect: lesson.activityIds.length - 1,
      stars: 2,
    });
  }
  return install;
}

const makeInstalls = (n, options) =>
  Promise.all(Array.from({ length: n }, () => makeInstall(options)));

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all([Install.deleteMany({}), LessonResult.deleteMany({}), Total.deleteMany({})]);
  clearGroupNumbers();
});

describe('GET /api/v1/stats (group numbers)', () => {
  it('shows a crystal and a world only from 10 installs', async () => {
    await makeInstalls(10, { lessons: ['numeria.l01', 'numeria.l02'] });
    await makeInstalls(9, { lessons: ['letterwood.l01'] });

    const res = await request(app).get('/api/v1/stats').expect(200);
    expect(res.headers['cache-control']).toContain('max-age=600');
    expect(res.body).toMatchObject({
      minimum: 10,
      worlds: { numeria: 10 },
      lessons: { 'numeria.l01': 10, 'numeria.l02': 10 },
    });
    expect(res.body.worlds.letterwood).toBeUndefined();
    expect(res.body.lessons['letterwood.l01']).toBeUndefined();
  });

  it('counts an install once per world however many crystals it lit', async () => {
    await makeInstalls(12, { lessons: ['numeria.l01', 'numeria.l02', 'numeria.l03'] });
    const { worlds } = await getGroupNumbers(NOW);
    expect(worlds.numeria).toBe(12);
  });

  it('holds nothing about one install', async () => {
    const installs = await makeInstalls(10);
    const res = await request(app).get('/api/v1/stats').expect(200);
    const text = JSON.stringify(res.body);
    for (const i of installs) expect(text).not.toContain(i.installId);
  });

  it('keeps its numbers for 10 minutes', async () => {
    await makeInstalls(10);
    expect((await getGroupNumbers(NOW)).lessons['numeria.l01']).toBe(10);
    await makeInstall();
    expect((await getGroupNumbers(NOW + 60000)).lessons['numeria.l01']).toBe(10);
    expect((await getGroupNumbers(NOW + 11 * 60000)).lessons['numeria.l01']).toBe(11);
  });
});

describe('12-month clean-up', () => {
  it('deletes installs unplayed for 12 months with their results, and keeps recent ones', async () => {
    const old = await makeInstall({ daysAgo: 400 });
    const recent = await makeInstall({ daysAgo: 300 });

    expect(await removeOldInstalls(NOW)).toBe(1);
    expect(await Install.exists({ installId: old.installId })).toBeNull();
    expect(await LessonResult.exists({ installId: old.installId })).toBeNull();
    expect(await Install.exists({ installId: recent.installId })).toBeTruthy();
    expect(await LessonResult.exists({ installId: recent.installId })).toBeTruthy();
  });

  it('keeps their counts as totals, so group numbers and dashboard totals never drop', async () => {
    await makeInstalls(6, {
      daysAgo: 400,
      lessons: ['numeria.l01', 'numeria.l02'],
      quests: ['numeria.q1'],
      badges: ['ach.first-light'],
    });
    await makeInstalls(5, { daysAgo: 2, lessons: ['numeria.l01'], badges: ['ach.first-light'] });
    const before = await getGroupNumbers(NOW);
    const dashBefore = await getDashboard(NOW);

    await removeOldInstalls(NOW);
    expect(await Install.countDocuments()).toBe(5);

    const after = await getGroupNumbers(NOW);
    expect(after.lessons['numeria.l01']).toBe(11);
    expect(after.worlds.numeria).toBe(before.worlds.numeria);

    const dash = await getDashboard(NOW);
    expect(dash.totals).toMatchObject({
      installs: 11,
      removedInstalls: 6,
      lessonsFinished: dashBefore.totals.lessonsFinished,
      crystalsLit: dashBefore.totals.crystalsLit,
    });
    const numeria = dash.worlds.find((w) => w.id === 'numeria');
    expect(numeria.lessons[0]).toMatchObject({ players: 11, finishes: 22, averageStars: 3 });
    expect(numeria.quests.find((q) => q.id === 'numeria.q1').installs).toBe(6);
    expect(dash.badges.find((b) => b.id === 'ach.first-light').installs).toBe(11);

    // Nothing in the kept totals belongs to one install.
    const kept = await Total.find().lean();
    expect(kept.every((t) => !('installId' in t))).toBe(true);
  });

  it('does nothing when no install is that old', async () => {
    await makeInstall({ daysAgo: 1 });
    expect(await removeOldInstalls(NOW)).toBe(0);
    expect(await Total.countDocuments()).toBe(0);
  });

  it('keeps an install played again just before the cut-off', async () => {
    await makeInstall({ daysAgo: KEEP_MS / DAY - 1 });
    expect(await removeOldInstalls(NOW)).toBe(0);
  });
});

describe('the dashboard numbers', () => {
  it('counts active installs, lessons per day, worlds, hardest activities and versions', async () => {
    await makeInstalls(3, { daysAgo: 1, lessons: ['numeria.l01'] });
    await makeInstalls(2, {
      daysAgo: 20,
      lessons: ['numeria.l01', 'letterwood.l01'],
      appVersion: '0.9.0',
    });

    const d = await getDashboard(NOW);
    expect(d.totals).toMatchObject({ installs: 5, active7: 3, active30: 5, crystalsLit: 7 });
    expect(d.perDay).toHaveLength(30);
    expect(d.perDay.reduce((s, x) => s + x.lessons, 0)).toBe(7);
    expect(
      d.perDay.find((x) => x.day === new Date(NOW - DAY).toISOString().slice(0, 10)).lessons,
    ).toBe(3);

    const numeria = d.worlds.find((w) => w.id === 'numeria');
    expect(numeria).toMatchObject({ players: 5, crystalsLit: 5 });
    const l01 = numeria.lessons[0];
    const activities = getLesson('numeria.l01').activityIds.length;
    expect(l01.accuracy).toBeCloseTo((activities - 1) / activities);
    expect(l01.averageMinutes).toBeCloseTo(6);

    // Every install missed each lesson's first activity first time.
    expect(d.hardest[0]).toMatchObject({
      activityId: 'numeria.l01.a01',
      lessonTitle: 'Counting to 20',
      answered: 5,
      accuracy: 0,
      revealedShare: 1,
    });
    expect(d.hardest.every((a) => a.answered >= 5)).toBe(true);
    expect(d.versions).toEqual([
      { version: '1.0.0', installs: 3, active30: 3 },
      { version: '0.9.0', installs: 2, active30: 2 },
    ]);
  });
});

describe('GET /dashboard', () => {
  it('asks for the password with the browser password box', async () => {
    const res = await request(app).get('/dashboard').expect(401);
    expect(res.headers['www-authenticate']).toMatch(/^Basic realm=/);
    expect(res.text).not.toContain('<table');
  });

  it('refuses a wrong password, whatever the user name', async () => {
    await request(app)
      .get('/dashboard')
      .set('Authorization', basic('not-the-password'))
      .expect(401);
    await request(app).get('/dashboard').set('Authorization', 'Bearer abc').expect(401);
  });

  it('shows the page with the right password, without any install ID', async () => {
    const installs = await makeInstalls(2);
    const res = await request(app)
      .get('/dashboard')
      .set('Authorization', basic(PASSWORD, 'anyone'))
      .expect(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.text).toContain('Lessons finished per day');
    expect(res.text).toContain('Counting to 20');
    for (const i of installs) expect(res.text).not.toContain(i.installId);
  });

  it('limits wrong passwords per network', async () => {
    const limited = createApp(
      testConfig({ DASHBOARD_PASSWORD: PASSWORD, DASHBOARD_RATE_LIMIT_MAX: '2' }),
    );
    await request(limited).get('/dashboard').set('Authorization', basic('wrong-1')).expect(401);
    await request(limited).get('/dashboard').set('Authorization', basic('wrong-2')).expect(401);
    await request(limited).get('/dashboard').set('Authorization', basic(PASSWORD)).expect(429);
  });

  it("doesn't exist without a password set", async () => {
    const off = createApp(testConfig());
    await request(off).get('/dashboard').set('Authorization', basic('anything-at-all')).expect(404);
  });
});
