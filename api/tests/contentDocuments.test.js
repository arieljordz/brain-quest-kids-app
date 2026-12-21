'use strict';
/**
 * Worlds, quests, badges, skills and avatars in Atlas (Phase 6.7c): published in the same releases
 * as lessons, sent to phones that understand them, and used by the checks and the dashboard.
 */
const crypto = require('node:crypto');
const request = require('supertest');
const { createApp } = require('../src/app');
const ContentRelease = require('../src/models/ContentRelease');
const Install = require('../src/models/Install');
const content = require('../src/config/content');
const contentService = require('../src/services/contentService');
const { publishContent, rollbackTo } = require('../src/services/releaseService');
const { getDashboard } = require('../src/services/dashboardService');
const { readContentSet } = require('../../content/scripts/contentSet');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

const app = createApp(testConfig({ RATE_LIMIT_MAX: '10000', INSTALL_RATE_LIMIT_MAX: '10000' }));
const sample = readContentSet(content.CONTENT_DIR);
const getContent = (query) => request(app).get('/api/v1/content').query(query);

/** Publishes the whole sample, as the first load into Atlas does. */
async function publishSample() {
  const result = await publishContent({ lessons: sample.lessons, documents: sample.documents });
  await contentService.ensureFresh({ force: true });
  return result;
}

/** The sample's documents with one replaced. */
const withDocument = (key, data) => new Map([...sample.documents, [key, data]]);

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all([ContentRelease.deleteMany({}), Install.deleteMany({})]);
  contentService.resetContentCache();
});

describe('publishing every kind of content', () => {
  it('loads everything as release 1, and publishes only what changes after that', async () => {
    const first = await publishSample();
    expect(first.version).toBe(1);
    expect(first.entries).toHaveLength(49);
    expect(first.documents.map((d) => d.key)).toEqual([
      'achievements',
      'avatars',
      'quests:atlas-isles',
      'quests:hearthvale',
      'quests:letterwood',
      'quests:numeria',
      'quests:sproutspire',
      'skills',
      'world:atlas-isles',
      'world:hearthvale',
      'world:letterwood',
      'world:numeria',
      'world:sproutspire',
    ]);

    const again = await publishContent({ lessons: sample.lessons, documents: sample.documents });
    expect(again.version).toBeNull();

    const world = { ...sample.documents.get('world:numeria'), name: 'Numeria Isle' };
    const second = await publishContent({
      lessons: sample.lessons,
      documents: withDocument('world:numeria', world),
    });
    expect(second.version).toBe(2);
    expect(second.entries).toEqual([]);
    expect(second.documents.map((d) => d.key)).toEqual(['world:numeria']);
  });

  it('rolls documents back with the lessons', async () => {
    await publishSample();
    const badges = sample.documents
      .get('achievements')
      .map((b) => (b.id === 'ach.first-light' ? { ...b, name: 'First Spark' } : b));
    await publishContent({ documents: withDocument('achievements', badges) });
    await contentService.ensureFresh({ force: true });
    expect(content.listAchievements().find((b) => b.id === 'ach.first-light').name).toBe(
      'First Spark',
    );

    const back = await rollbackTo(1);
    expect(back.version).toBe(3);
    expect(back.documents.map((d) => d.key)).toEqual(['achievements']);
    await contentService.ensureFresh({ force: true });
    expect(content.listAchievements().find((b) => b.id === 'ach.first-light').name).not.toBe(
      'First Spark',
    );
  });
});

describe('GET /content with documents', () => {
  it('sends worlds, quests and badges to phones that understand them', async () => {
    await publishSample();
    const all = await getContent({ format: 2, since: 0 }).expect(200);
    expect(all.body.release).toBe(1);
    expect(all.body.lessons).toHaveLength(49);
    expect(Object.keys(all.body.documents)).toHaveLength(13);
    expect(all.body.documents['world:numeria'].name).toBe(
      sample.documents.get('world:numeria').name,
    );

    // Older apps (format 1) get lessons only.
    const old = await getContent({ format: 1, since: 0 }).expect(200);
    expect(old.body.documents).toBeUndefined();
    expect(old.body.lessons).toHaveLength(49);

    const world = { ...sample.documents.get('world:numeria'), name: 'Numeria Isle' };
    await publishContent({ documents: withDocument('world:numeria', world) });
    contentService.resetContentCache();
    const changed = await getContent({ format: 2, since: 1 }).expect(200);
    expect(changed.body).toEqual({
      release: 2,
      lessons: [],
      documents: { 'world:numeria': world },
    });
  });
});

describe('the server uses the published content', () => {
  it('shows published world and badge names on the dashboard', async () => {
    await publishSample();
    const world = { ...sample.documents.get('world:numeria'), name: 'Numeria Isle' };
    const badges = sample.documents
      .get('achievements')
      .map((b) => (b.id === 'ach.first-light' ? { ...b, name: 'First Spark' } : b));
    await publishContent({
      documents: new Map([...sample.documents, ['world:numeria', world], ['achievements', badges]]),
    });
    await contentService.ensureFresh({ force: true });

    const d = await getDashboard();
    expect(d.content).toMatchObject({ release: 2, worlds: 5, lessons: 49, quests: 45, badges: 25 });
    expect(d.worlds.find((w) => w.id === 'numeria').name).toBe('Numeria Isle');
    expect(d.badges.find((b) => b.id === 'ach.first-light').name).toBe('First Spark');
  });

  it('checks results against the published quests and badges', async () => {
    await publishSample();
    const quests = sample.documents
      .get('quests:numeria')
      .map((q) => ({ ...q, title: `${q.title}!` }));
    await publishContent({ documents: withDocument('quests:numeria', quests) });
    await contentService.ensureFresh({ force: true });
    expect(content.questWorldOf('numeria.q1')).toBe('numeria');
    expect(content.getWorld('numeria').quests[0].title).toBe(`${quests[0].title}`);
    expect(content.isAchievement('ach.first-light')).toBe(true);
    expect(content.isAchievement('ach.made-up')).toBe(false);

    const lesson = sample.lessons.get('numeria.l01');
    const finishedAt = new Date();
    const res = await request(app)
      .post(`/api/v1/installs/${crypto.randomUUID()}/lesson-results`)
      .send({
        clientResultId: crypto.randomUUID(),
        lessonId: lesson.id,
        contentVersion: content.getWorld('numeria').version,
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
        quests: ['numeria.q1', 'numeria.q99'],
        badges: ['ach.first-light', 'ach.made-up'],
      })
      .expect(201);
    expect(res.body).toBeDefined();
    const install = await Install.findOne().lean();
    expect(install.quests).toEqual(['numeria.q1']);
    expect(install.badges).toEqual(['ach.first-light']);
  });
});
