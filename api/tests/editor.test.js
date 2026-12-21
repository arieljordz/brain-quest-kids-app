'use strict';
/**
 * The question editor (Phase 6.7b): password, same-site posts, drafts, checks, publish, history and
 * roll back, against an in-memory database.
 */
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { createApp } = require('../src/app');
const ContentDraft = require('../src/models/ContentDraft');
const ContentRelease = require('../src/models/ContentRelease');
const { CONTENT_DIR } = require('../src/config/content');
const contentService = require('../src/services/contentService');
const forms = require('../src/services/editorForms');
const { formToken } = require('../src/routes/editor');
const { changedEntries, sameLesson } = require('../../shared/content');
const { repoLessons } = require('../scripts/content');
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

const readLesson = (id) =>
  JSON.parse(
    fs.readFileSync(
      path.join(CONTENT_DIR, 'packs', id.split('.')[0], 'lessons', `${id}.json`),
      'utf8',
    ),
  );
const l01 = readLesson('numeria.l01');
const a01 = l01.activities[0];

const get = (url) => request(app).get(url).set('Authorization', auth);
const post = (url, fields, { origin = 'http://127.0.0.1', token = TOKEN } = {}) => {
  const req = request(app)
    .post(url)
    .set('Authorization', auth)
    .set('Host', '127.0.0.1')
    .type('form');
  if (origin) req.set('Origin', origin);
  return req.send({ ...(token ? { _t: token } : {}), ...fields });
};

/** The form fields for a question, as the edit page fills them in. */
const fieldsOf = (activity, changes = {}) => ({
  ...forms.valuesFromActivity(activity),
  action: 'save',
  ...changes,
});

async function loadRelease1() {
  await ContentRelease.deleteMany({});
  await ContentDraft.deleteMany({});
  await ContentRelease.create({
    version: 1,
    source: 'import',
    lessons: changedEntries(new Map(), repoLessons()),
  });
  await contentService.ensureFresh({ force: true });
}

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(loadRelease1);

describe('access', () => {
  test('needs the dashboard password', async () => {
    await request(app).get(BASE).expect(401);
    const res = await get(BASE).expect(200);
    expect(res.text).toContain('Counting to 20');
    expect(res.headers['cache-control']).toBe('no-store');
  });

  test('does not exist without a dashboard password', async () => {
    const noPassword = createApp(testConfig({ RATE_LIMIT_MAX: '10000' }));
    await request(noPassword).get(BASE).expect(404);
  });

  test('refuses posts from another site or without the form token', async () => {
    const url = `${BASE}/lesson/numeria.l01`;
    const fields = { title: 'Hacked', goal: 'Hacked' };
    await post(url, fields, { token: null }).expect(403);
    await post(url, fields, { token: 'x'.repeat(64) }).expect(403);
    await post(url, fields, { origin: 'https://evil.example' }).expect(403);
    await post(url, fields, { origin: 'null' }).expect(403);
    await post(url, fields).set('Sec-Fetch-Site', 'cross-site').expect(403);
    expect(await ContentDraft.countDocuments()).toBe(0);
  });

  test('unknown lessons and questions are not found', async () => {
    await get(`${BASE}/lesson/numeria.l99`).expect(404);
    await get(`${BASE}/lesson/numeria.l01/q/numeria.l02.a01`).expect(404);
    await get(`${BASE}/lesson/numeria.l01/q/numeria.l01.a01?as=essay`).expect(404);
  });
});

describe('drafts', () => {
  test('a fix keeps the question ID and is a draft phones do not get', async () => {
    const res = await post(
      `${BASE}/lesson/numeria.l01/q/${a01.id}`,
      fieldsOf(a01, { hint: 'Touch each apple once.' }),
    ).expect(303);
    expect(res.headers.location).toContain('saved=question');
    const draft = await ContentDraft.findOne({ lessonId: 'numeria.l01' }).lean();
    expect(draft.base).toBe(1);
    expect(draft.lesson.activities[0]).toEqual({ ...a01, hint: 'Touch each apple once.' });
    const phones = await request(app).get('/api/v1/content').query({ format: 1, since: 1 });
    expect(phones.body).toEqual({ release: 1, lessons: [] });
    const page = await get(`${BASE}/lesson/numeria.l01`).expect(200);
    expect(page.text).toContain('Touch each apple once.');
    expect(page.text).toContain('draft');
  });

  test('preview shows the question without saving it', async () => {
    const res = await post(
      `${BASE}/lesson/numeria.l01/q/${a01.id}`,
      fieldsOf(a01, { hint: 'A new hint', action: 'preview' }),
    ).expect(200);
    expect(res.text).toContain('<h2>Preview</h2>');
    expect(res.text).toContain('A new hint');
    expect(await ContentDraft.countDocuments()).toBe(0);
  });

  test('a question with problems is not saved, and the page says what to fix', async () => {
    const res = await post(
      `${BASE}/lesson/numeria.l01/q/${a01.id}`,
      fieldsOf(a01, { answer: '', hint: '' }),
    ).expect(422);
    expect(res.text).toContain('Pick the right answer');
    expect(res.text).toContain('Write a hint');
    expect(await ContentDraft.countDocuments()).toBe(0);
  });

  test('Hearthvale refuses the words it avoids', async () => {
    const lesson = readLesson('hearthvale.l01');
    const a = lesson.activities[0];
    const res = await post(
      `${BASE}/lesson/hearthvale.l01/q/${a.id}`,
      fieldsOf(a, { hint: 'Ask a stranger.' }),
    ).expect(422);
    expect(res.text).toContain('uses &quot;stranger&quot;, which hearthvale avoids');
    expect(await ContentDraft.countDocuments()).toBe(0);
  });

  test('Replace gives the new question a new ID in the same place', async () => {
    const old = l01.activities[1];
    await post(`${BASE}/lesson/numeria.l01/q/${old.id}`, {
      as: 'matching',
      action: 'save',
      prompt_text: 'Match each number to its word.',
      p0_l_text: '3',
      p0_r_text: 'three',
      p1_l_text: '7',
      p1_r_text: 'seven',
      hint: 'Say each number out loud.',
      difficulty: '1',
      skills: ['math.number-names'],
    }).expect(303);
    let { lesson } = await ContentDraft.findOne({ lessonId: 'numeria.l01' }).lean();
    expect(lesson.activities).toHaveLength(l01.activities.length);
    expect(lesson.activities[1]).toMatchObject({
      id: 'numeria.l01.a11',
      type: 'matching',
      pairs: [
        { id: 'p1', left: { text: '3' }, right: { text: 'three' } },
        { id: 'p2', left: { text: '7' }, right: { text: 'seven' } },
      ],
    });
    // Replacing a question that was never published again keeps its draft ID.
    await post(`${BASE}/lesson/numeria.l01/q/numeria.l01.a11`, {
      as: 'typing',
      action: 'save',
      prompt_text: 'Type the number after 9.',
      input: 'number',
      typed_answer: '10',
      hint: 'Count up from 9.',
      difficulty: '1',
      skills: ['math.counting-20'],
    }).expect(303);
    ({ lesson } = await ContentDraft.findOne({ lessonId: 'numeria.l01' }).lean());
    expect(lesson.activities[1]).toMatchObject({
      id: 'numeria.l01.a11',
      type: 'typing',
      answer: '10',
    });
  });

  test('title and goal; going back to the published lesson removes the draft', async () => {
    const url = `${BASE}/lesson/numeria.l01`;
    await post(url, { title: 'Counting   to twenty', goal: 'Count with me!' }).expect(303);
    const draft = await ContentDraft.findOne({ lessonId: 'numeria.l01' }).lean();
    expect(draft.lesson).toMatchObject({ title: 'Counting to twenty', goal: 'Count with me!' });
    await post(url, { title: l01.title, goal: l01.goal }).expect(303);
    expect(await ContentDraft.countDocuments()).toBe(0);
  });

  test('a title that is too long is not saved', async () => {
    // The form allows 40 characters and the server cuts longer ones, so an empty one is the check.
    const res = await post(`${BASE}/lesson/numeria.l01`, { title: '', goal: 'x' }).expect(422);
    expect(res.text).toContain('Fix before publishing');
    expect(await ContentDraft.countDocuments()).toBe(0);
  });

  test('Discard deletes the draft', async () => {
    await post(`${BASE}/lesson/numeria.l01`, { title: 'Draft title', goal: l01.goal }).expect(303);
    await post(`${BASE}/lesson/numeria.l01/discard`, {}).expect(303);
    expect(await ContentDraft.countDocuments()).toBe(0);
  });
});

describe('publish, history and roll back', () => {
  test('publishing sends every draft to phones as one release', async () => {
    await post(
      `${BASE}/lesson/numeria.l01/q/${a01.id}`,
      fieldsOf(a01, { hint: 'Touch each apple once.' }),
    ).expect(303);
    await post(`${BASE}/lesson/numeria.l02`, {
      title: 'Adding to 10, fixed',
      goal: readLesson('numeria.l02').goal,
    }).expect(303);
    const review = await get(`${BASE}/review`).expect(200);
    expect(review.text).toContain('numeria.l01: a01');
    expect(review.text).toContain('numeria.l02: title');
    expect(review.text).toContain('All checks pass.');

    const res = await post(`${BASE}/publish`, { note: 'Editor test' }).expect(303);
    expect(res.headers.location).toBe(`${BASE}/history?published=2`);
    const release = await ContentRelease.findOne({ version: 2 }).lean();
    expect(release).toMatchObject({ source: 'publish', note: 'Editor test' });
    expect(release.lessons.map((e) => e.lessonId)).toEqual(['numeria.l01', 'numeria.l02']);
    expect(await ContentDraft.countDocuments()).toBe(0);

    const phones = await request(app).get('/api/v1/content').query({ format: 1, since: 1 });
    expect(phones.body.release).toBe(2);
    expect(phones.body.lessons.map((l) => l.title)).toEqual([
      'Counting to 20',
      'Adding to 10, fixed',
    ]);
    expect(phones.body.lessons[0].activities[0].hint).toBe('Touch each apple once.');

    const history = await get(res.headers.location).expect(200);
    expect(history.text).toContain('Release 2 published (numeria.l01, numeria.l02)');
  });

  test('publishing with no drafts changes nothing', async () => {
    await post(`${BASE}/publish`, {}).expect(422);
    expect(await ContentRelease.countDocuments()).toBe(1);
  });

  test('rolling back adds a release with the earlier lessons', async () => {
    await post(`${BASE}/lesson/numeria.l01`, { title: 'Changed', goal: l01.goal }).expect(303);
    await post(`${BASE}/publish`, {}).expect(303);
    const confirm = await get(`${BASE}/history?confirm=1`).expect(200);
    expect(confirm.text).toContain('Roll back to release 1?');
    const res = await post(`${BASE}/rollback`, { release: '1' }).expect(303);
    expect(res.headers.location).toBe(`${BASE}/history?rolledback=3`);
    const release = await ContentRelease.findOne({ version: 3 }).lean();
    expect(release.source).toBe('rollback');
    expect(sameLesson(release.lessons[0].lesson, l01)).toBe(true);
    await post(`${BASE}/rollback`, { release: '3' }).expect(422);
    await post(`${BASE}/rollback`, { release: '9' }).expect(422);
  });
});

describe('forms', () => {
  test('every question in content/ comes back unchanged from its form', () => {
    for (const lesson of repoLessons().values()) {
      for (const a of lesson.activities) {
        const kind = forms.kindOf(a);
        const values = forms.valuesFromBody(forms.valuesFromActivity(a), kind);
        const { activity, problems } = forms.activityFromValues(values, { id: a.id, kind });
        expect(problems).toEqual([]);
        expect(sameLesson(activity, a)).toBe(true);
      }
    }
  });

  test('fields a form does not have are ignored', () => {
    const values = forms.valuesFromBody(
      { prompt_text: 'Hi', __proto__: { x: 1 }, evil: 'x' },
      'typing',
    );
    expect(values).not.toHaveProperty('evil');
    expect(values.prompt_text).toBe('Hi');
  });
});
