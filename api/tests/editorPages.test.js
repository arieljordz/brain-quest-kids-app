'use strict';
/**
 * The editor's world, quests, badges and skill names pages (Phase 6.7d): drafts, checks, discard,
 * and publishing them with lesson drafts as one release, against an in-memory database.
 */
const request = require('supertest');
const { createApp } = require('../src/app');
const ContentDraft = require('../src/models/ContentDraft');
const ContentRelease = require('../src/models/ContentRelease');
const DocumentDraft = require('../src/models/DocumentDraft');
const content = require('../src/config/content');
const contentService = require('../src/services/contentService');
const docs = require('../src/services/editorDocuments');
const { publishContent } = require('../src/services/releaseService');
const { formToken } = require('../src/routes/editor');
const { readContentSet } = require('../../content/scripts/contentSet');
const { startTestDb, stopTestDb } = require('./helpers/testDb');
const { testConfig } = require('./helpers/testConfig');

jest.setTimeout(60000);

const PASSWORD = 'owner-dash-pass-1';
const app = createApp(
  testConfig({
    RATE_LIMIT_MAX: '10000',
    DASHBOARD_PASSWORD: PASSWORD,
    DASHBOARD_RATE_LIMIT_MAX: '1000',
  }),
);
const TOKEN = formToken(PASSWORD);
const BASE = '/dashboard/questions';
const auth = `Basic ${Buffer.from(`owner:${PASSWORD}`).toString('base64')}`;
const sample = readContentSet(content.CONTENT_DIR);

const get = (url) => request(app).get(url).set('Authorization', auth);
const post = (url, fields, { token = TOKEN } = {}) =>
  request(app)
    .post(url)
    .set('Authorization', auth)
    .set('Host', '127.0.0.1')
    .set('Origin', 'http://127.0.0.1')
    .type('form')
    .send({ ...(token ? { _t: token } : {}), ...fields });

/** The page's form as it opens, with some fields changed. */
const formOf = (key, changes = {}) => ({
  ...docs.valuesFromDocument(key, sample.documents.get(key)),
  ...changes,
});

const PAGES = {
  'world:numeria': `${BASE}/world/numeria`,
  'quests:numeria': `${BASE}/quests/numeria`,
  achievements: `${BASE}/badges`,
  skills: `${BASE}/skills`,
};

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await Promise.all([
    ContentRelease.deleteMany({}),
    ContentDraft.deleteMany({}),
    DocumentDraft.deleteMany({}),
  ]);
  contentService.resetContentCache();
  await publishContent({ lessons: sample.lessons, documents: sample.documents });
  await contentService.ensureFresh({ force: true });
});

describe('pages', () => {
  test('the first page lists every world, quest, badge and skill names page', async () => {
    const res = await get(BASE).expect(200);
    for (const url of Object.values(PAGES)) expect(res.text).toContain(`href="${url}"`);
    expect(res.text).toContain('Badges (25)');
    expect(res.text).not.toContain('avatar');
  });

  test('every page opens with what phones have, and saving it unchanged makes no draft', async () => {
    for (const [key, url] of Object.entries(PAGES)) {
      const page = await get(url).expect(200);
      expect(page.text).toContain('Save draft');
      expect(page.text).not.toContain('undefined');
      await post(url, formOf(key)).expect(303);
    }
    expect(await DocumentDraft.countDocuments()).toBe(0);
  });

  test('unknown pages and avatars do not exist', async () => {
    await get(`${BASE}/world/nowhere`).expect(404);
    await get(`${BASE}/quests/nowhere`).expect(404);
    await get(`${BASE}/avatars`).expect(404);
    await post(`${BASE}/discard-page`, { key: 'avatars' }).expect(404);
    await post(`${BASE}/discard-page`, { key: 'world:nowhere' }).expect(404);
  });

  test('posts need the form token', async () => {
    await post(PAGES['world:numeria'], formOf('world:numeria', { name: 'X' }), {
      token: null,
    }).expect(403);
    expect(await DocumentDraft.countDocuments()).toBe(0);
  });
});

describe('drafts', () => {
  test('a world, a quest, a badge and a skill go out with a lesson as one release', async () => {
    await post(
      PAGES['world:numeria'],
      formOf('world:numeria', { name: 'Numeria Isle', primary: '#112233' }),
    ).expect(303);
    await post(
      PAGES['quests:numeria'],
      formOf('quests:numeria', { '0_title': 'Count the Shells', '0_count': '4', '0_xp': '60' }),
    ).expect(303);
    await post(PAGES.achievements, formOf('achievements', { '0_name': 'First Spark' })).expect(303);
    await post(
      PAGES.skills,
      formOf('skills', {
        s0_name: 'Counting up to 20',
        new0_tag: 'math.halves',
        new0_name: 'Halves',
      }),
    ).expect(303);
    await post(`${BASE}/lesson/numeria.l02`, {
      title: 'Counting to 100, fixed',
      goal: sample.lessons.get('numeria.l02').goal,
    }).expect(303);

    const page = await get(PAGES['world:numeria']).expect(200);
    expect(page.text).toContain('Numeria Isle');
    expect(page.text).toContain('draft');

    const review = await get(`${BASE}/review`).expect(200);
    expect(review.text).toContain('world name, main color');
    expect(review.text).toContain('numeria.q1: title, goal, xp reward');
    expect(review.text).toContain('ach.first-light: name');
    expect(review.text).toContain('renamed math.counting-20; new math.halves');
    expect(review.text).toContain('All checks pass.');

    // Phones see nothing before publishing.
    expect(content.getWorld('numeria').name).toBe('Numeria');

    const res = await post(`${BASE}/publish`, { note: 'Pages test' }).expect(303);
    expect(res.headers.location).toBe(`${BASE}/history?published=2`);
    const release = await ContentRelease.findOne({ version: 2 }).lean();
    expect(release.lessons.map((e) => e.lessonId)).toEqual(['numeria.l02']);
    expect(release.documents.map((d) => d.key)).toEqual([
      'achievements',
      'quests:numeria',
      'skills',
      'world:numeria',
    ]);
    expect(await DocumentDraft.countDocuments()).toBe(0);
    expect(await ContentDraft.countDocuments()).toBe(0);

    expect(content.getWorld('numeria').name).toBe('Numeria Isle');
    expect(content.getWorld('numeria').quests[0]).toMatchObject({
      id: 'numeria.q1',
      title: 'Count the Shells',
      goal: { type: 'complete_lessons', count: 4 },
      rewards: { xp: 60 },
    });
    expect(content.listAchievements()[0].name).toBe('First Spark');
    expect(content.skillName('math.halves')).toBe('Halves');

    const sent = await request(app).get('/api/v1/content?format=2&since=1').expect(200);
    expect(Object.keys(sent.body.documents).sort()).toEqual([
      'achievements',
      'quests:numeria',
      'skills',
      'world:numeria',
    ]);
  });

  test('problems are refused with a plain message and nothing is saved', async () => {
    const cases = [
      [PAGES['world:numeria'], formOf('world:numeria', { name: '' }), "World name can't be empty."],
      [
        PAGES['world:numeria'],
        formOf('world:numeria', { primary: 'red' }),
        'Main color must be a color',
      ],
      [
        PAGES['quests:numeria'],
        formOf('quests:numeria', { '1_count': '0' }),
        'numeria.q2: Goal must be a whole number from 1 to 100.',
      ],
      [
        PAGES['quests:numeria'],
        formOf('quests:numeria', { '0_xp': '5000' }),
        'XP reward must be a whole number from 0 to 1000.',
      ],
      [
        PAGES.achievements,
        formOf('achievements', { '2_count': '0' }),
        'Number must be a whole number',
      ],
      [PAGES.achievements, formOf('achievements', { '0_name': 'x'.repeat(31) }), 'longer than 30'],
      [
        PAGES.skills,
        formOf('skills', { new0_tag: 'Not a tag', new0_name: 'X' }),
        'the tag must look like',
      ],
      [
        PAGES.skills,
        formOf('skills', { new0_tag: 'math.counting-20', new0_name: 'Again' }),
        'already exists',
      ],
      [
        PAGES['quests:numeria'],
        formOf('quests:numeria', { '0_id': 'numeria.q9' }),
        'The content changed after you opened this page.',
      ],
    ];
    for (const [url, fields, text] of cases) {
      const res = await post(url, fields).expect(422);
      expect(res.text).toContain(text.replace(/'/g, '&#39;'));
    }
    expect(await DocumentDraft.countDocuments()).toBe(0);
  });

  test("Hearthvale's avoided words are refused in its world and quest text", async () => {
    const quests = await post(
      `${BASE}/quests/hearthvale`,
      formOf('quests:hearthvale', { '0_story': 'Never talk to a stranger on the way!' }),
    ).expect(422);
    expect(quests.text).toContain('uses &quot;stranger&quot;, which hearthvale avoids');
    const world = await post(
      `${BASE}/world/hearthvale`,
      formOf('world:hearthvale', { description: 'A kind village with no stranger in sight.' }),
    ).expect(422);
    expect(world.text).toContain('which hearthvale avoids');
    // Other worlds may use the word.
    await post(
      `${BASE}/quests/numeria`,
      formOf('quests:numeria', { '0_story': 'A stranger left numbers in my caves!' }),
    ).expect(303);
    expect(await DocumentDraft.countDocuments()).toBe(1);
  });

  test('discard puts back what phones have', async () => {
    await post(PAGES.achievements, formOf('achievements', { '0_name': 'First Spark' })).expect(303);
    expect(await DocumentDraft.countDocuments()).toBe(1);
    const res = await post(`${BASE}/discard-page`, { key: 'achievements' }).expect(303);
    expect(res.headers.location).toBe(`${PAGES.achievements}?saved=discarded`);
    expect(await DocumentDraft.countDocuments()).toBe(0);
    const page = await get(PAGES.achievements).expect(200);
    expect(page.text).toContain('value="First Light"');

    // From the review page, back to the review page.
    await post(PAGES.skills, formOf('skills', { s0_name: 'Counting up to 20' })).expect(303);
    const back = await post(`${BASE}/discard-page`, { key: 'skills', back: 'review' }).expect(303);
    expect(back.headers.location).toBe(`${BASE}/review`);
  });

  test('rolling back brings documents back too', async () => {
    await post(PAGES['world:numeria'], formOf('world:numeria', { name: 'Numeria Isle' })).expect(
      303,
    );
    await post(`${BASE}/publish`, {}).expect(303);
    expect(content.getWorld('numeria').name).toBe('Numeria Isle');
    await post(`${BASE}/rollback`, { release: '1' }).expect(303);
    expect(content.getWorld('numeria').name).toBe('Numeria');
    const history = await get(`${BASE}/history`).expect(200);
    expect(history.text).toContain('world:numeria');
  });
});
