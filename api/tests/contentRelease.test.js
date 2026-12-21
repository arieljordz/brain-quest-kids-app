'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { createApp } = require('../src/app');
const ContentRelease = require('../src/models/ContentRelease');
const Install = require('../src/models/Install');
const LessonResult = require('../src/models/LessonResult');
const { CONTENT_DIR, getWorld } = require('../src/config/content');
const contentService = require('../src/services/contentService');
const { getDashboard } = require('../src/services/dashboardService');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ RATE_LIMIT_MAX: '10000', INSTALL_RATE_LIMIT_MAX: '10000' }));

const readLesson = (id) =>
  JSON.parse(
    fs.readFileSync(
      path.join(CONTENT_DIR, 'packs', id.split('.')[0], 'lessons', `${id}.json`),
      'utf8',
    ),
  );
const entry = (lesson) => ({
  lessonId: lesson.id,
  worldId: lesson.worldId,
  format: lesson.format ?? 1,
  lesson,
});

const l01 = readLesson('numeria.l01');
const l02 = readLesson('numeria.l02');
// Release 2: a fixed title, and question 10 swapped for a new one with a new ID.
const l01v2 = {
  ...l01,
  title: 'Counting to 20, fixed',
  activities: [...l01.activities.slice(0, 9), { ...l01.activities[9], id: 'numeria.l01.a11' }],
};

async function publish(releases) {
  await ContentRelease.deleteMany({});
  await ContentRelease.create(releases);
  await contentService.ensureFresh({ force: true });
}

const getContent = (query) => request(app).get('/api/v1/content').query(query);

function resultFor(lesson) {
  const finishedAt = new Date();
  return {
    clientResultId: crypto.randomUUID(),
    lessonId: lesson.id,
    contentVersion: getWorld('numeria').version,
    appVersion: '1.0.0',
    startedAt: new Date(finishedAt.getTime() - 60000).toISOString(),
    finishedAt: finishedAt.toISOString(),
    localDate: finishedAt.toISOString().slice(0, 10),
    activities: lesson.activities.map((a) => ({
      activityId: a.id,
      correct: true,
      tries: 1,
      hintUsed: false,
      timeMs: 5000,
    })),
    level: 1,
    quests: [],
    badges: [],
  };
}

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all([
    ContentRelease.deleteMany({}),
    Install.deleteMany({}),
    LessonResult.deleteMany({}),
  ]);
  contentService.resetContentCache();
});

describe('GET /content', () => {
  it('answers release 0 and no lessons before anything is published', async () => {
    const res = await getContent({ format: 1, since: 0 }).expect(200);
    expect(res.body).toEqual({ release: 0, lessons: [] });
  });

  it('sends only the lessons changed after the phone’s release', async () => {
    await publish([
      { version: 1, source: 'import', lessons: [entry(l01), entry(l02)] },
      { version: 2, source: 'publish', lessons: [entry(l01v2)] },
    ]);

    const all = await getContent({ format: 1, since: 0 }).expect(200);
    expect(all.body.release).toBe(2);
    expect(all.body.lessons.map((l) => l.title)).toEqual(['Counting to 20, fixed', l02.title]);

    const fromOne = await getContent({ format: 1, since: 1 }).expect(200);
    expect(fromOne.body).toEqual({ release: 2, lessons: [l01v2] });

    const upToDate = await getContent({ format: 1, since: 2 }).expect(200);
    expect(upToDate.body).toEqual({ release: 2, lessons: [] });
  });

  it('keeps a lesson in a newer format from phones that cannot show it', async () => {
    const pools = { ...l01v2, format: 2, title: 'Pools' };
    await publish([
      { version: 1, source: 'import', lessons: [entry(l01)] },
      { version: 2, source: 'publish', lessons: [entry(pools)] },
    ]);
    const old = await getContent({ format: 1, since: 1 }).expect(200);
    expect(old.body).toEqual({ release: 2, lessons: [] });
    const updated = await getContent({ format: 2, since: 1 }).expect(200);
    expect(updated.body.lessons.map((l) => l.title)).toEqual(['Pools']);
  });

  it('takes only the format and release, nothing else', async () => {
    await getContent({ format: 1, since: 0, installId: crypto.randomUUID() }).expect(400);
    await getContent({ since: 0 }).expect(400);
    await getContent({ format: 'x' }).expect(400);
  });
});

describe('results and the dashboard with published releases', () => {
  it('accepts results from the old and the new version of a lesson', async () => {
    await publish([
      { version: 1, source: 'import', lessons: [entry(l01)] },
      { version: 2, source: 'publish', lessons: [entry(l01v2)] },
    ]);
    const send = (body) =>
      request(app).post(`/api/v1/installs/${crypto.randomUUID()}/lesson-results`).send(body);

    await send(resultFor(l01)).expect(201);
    await send(resultFor(l01v2)).expect(201);

    const made = { ...l01v2, activities: l01v2.activities.map((a, i) => ({ ...a, id: `x${i}` })) };
    await send(resultFor(made)).expect(400);
  });

  it('shows published titles and the release on the dashboard', async () => {
    await publish([
      { version: 1, source: 'import', lessons: [entry(l01), entry(l02)] },
      { version: 2, source: 'publish', lessons: [entry(l01v2)] },
    ]);
    const d = await getDashboard();
    // The whole content counts: published lessons, the rest from the content folder (the sample).
    expect(d.content).toMatchObject({ release: 2, worlds: 5, lessons: 49, questions: 490 });
    expect(d.content.quests).toBe(45);
    expect(d.content.badges).toBe(25);
    const numeria = d.worlds.find((w) => w.id === 'numeria');
    expect(numeria.lessons[0].title).toBe('Counting to 20, fixed');
  });

  it('says when nothing is published', async () => {
    await contentService.ensureFresh({ force: true });
    const d = await getDashboard();
    expect(d.content).toMatchObject({ release: 0, lessons: 49 });
  });
});
