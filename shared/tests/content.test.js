'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CONTENT_FORMAT,
  DOCUMENT_FORMAT,
  formatOf,
  publishedDocuments,
  changedDocuments,
  publishedLessons,
  latestVersion,
  updateFor,
  activityListsByLesson,
  sameLesson,
  changedEntries,
} = require('../content');

const lesson = (id, title, acts = ['a01', 'a02'], extra = {}) => ({
  id,
  worldId: id.split('.')[0],
  title,
  activities: acts.map((a) => ({ id: `${id}.${a}` })),
  ...extra,
});
const entry = (l) => ({ lessonId: l.id, worldId: l.worldId, format: formatOf(l), lesson: l });

const releases = [
  { version: 1, lessons: [entry(lesson('w.l01', 'One')), entry(lesson('w.l02', 'Two'))] },
  { version: 2, lessons: [entry(lesson('w.l02', 'Two, fixed'))] },
  { version: 3, lessons: [entry(lesson('w.l01', 'One, pools', ['a01'], { format: 2 }))] },
];

test('formatOf defaults to 1 and the code understands format 2 (documents)', () => {
  assert.equal(CONTENT_FORMAT, 2);
  assert.equal(DOCUMENT_FORMAT, 2);
  assert.equal(formatOf({}), 1);
  assert.equal(formatOf({ format: 2 }), 2);
  assert.equal(formatOf({ format: 'x' }), 1);
});

test('publishedLessons keeps the newest version a phone can show', () => {
  const all = publishedLessons(releases);
  assert.equal(all.get('w.l01').lesson.title, 'One, pools');
  assert.equal(all.get('w.l02').version, 2);

  const format1 = publishedLessons(releases, { format: 1 });
  assert.equal(format1.get('w.l01').lesson.title, 'One');
  assert.equal(format1.get('w.l01').version, 1);

  const atRelease1 = publishedLessons(releases, { upTo: 1 });
  assert.equal(atRelease1.get('w.l02').lesson.title, 'Two');
});

test('latestVersion is 0 with no releases', () => {
  assert.equal(latestVersion([]), 0);
  assert.equal(latestVersion(releases), 3);
});

test('updateFor sends only lessons changed since the phone’s release', () => {
  assert.deepEqual(
    updateFor(releases, { since: 1, format: 1 }).lessons.map((l) => l.title),
    ['Two, fixed'],
  );
  assert.deepEqual(updateFor(releases, { since: 3, format: 1 }), { release: 3, lessons: [] });
  assert.deepEqual(updateFor(releases, { since: 3, format: 2 }), {
    release: 3,
    lessons: [],
    documents: {},
  });
  // A newer format reaches phones that understand it.
  assert.deepEqual(
    updateFor(releases, { since: 2, format: 2 }).lessons.map((l) => l.title),
    ['One, pools'],
  );
  // From nothing: every lesson.
  assert.equal(updateFor(releases, { since: 0, format: 1 }).lessons.length, 2);
  // A phone ahead of the server gets every lesson.
  assert.equal(updateFor(releases, { since: 9, format: 1 }).lessons.length, 2);
  assert.deepEqual(updateFor([], { since: 0, format: 1 }), { release: 0, lessons: [] });
  assert.deepEqual(updateFor([], { since: 0 }), { release: 0, lessons: [], documents: {} });
});

test('activityListsByLesson remembers every activity list a lesson has had', () => {
  const lists = activityListsByLesson(releases);
  assert.ok(lists.get('w.l01').has('w.l01.a01|w.l01.a02'));
  assert.ok(lists.get('w.l01').has('w.l01.a01'));
  assert.equal(lists.get('w.l02').size, 1);
});

test('sameLesson ignores key order', () => {
  assert.ok(sameLesson({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 }));
  assert.ok(!sameLesson({ a: 1 }, { a: 2 }));
});

test('changedEntries lists only lessons that differ', () => {
  const published = publishedLessons(releases, { format: 1 });
  const wanted = new Map([
    ['w.l01', lesson('w.l01', 'One')],
    ['w.l02', lesson('w.l02', 'Two again')],
  ]);
  const changed = changedEntries(published, wanted);
  assert.deepEqual(
    changed.map((e) => [e.lessonId, e.lesson.title, e.format]),
    [['w.l02', 'Two again', 1]],
  );
  // Against nothing published, every lesson is new.
  assert.equal(changedEntries(new Map(), wanted).length, 2);
});

// Phase 6.7c: worlds, quests, badges, skills and avatars ride in the same releases.
const docReleases = [
  {
    version: 1,
    lessons: [],
    documents: [
      { key: 'achievements', format: 2, data: [{ id: 'ach.a', name: 'A' }] },
      { key: 'world:w', format: 2, data: { id: 'w', name: 'W' } },
    ],
  },
  {
    version: 2,
    lessons: [],
    documents: [{ key: 'world:w', format: 2, data: { id: 'w', name: 'W2' } }],
  },
  { version: 3, lessons: [{ lessonId: 'w.l01', format: 1, lesson: lesson('w.l01', 'One') }] },
];

test('publishedDocuments keeps the newest version of each document', () => {
  const docs = publishedDocuments(docReleases);
  assert.equal(docs.get('world:w').data.name, 'W2');
  assert.equal(docs.get('world:w').version, 2);
  assert.equal(docs.get('achievements').version, 1);
  assert.equal(publishedDocuments(docReleases, { upTo: 1 }).get('world:w').data.name, 'W');
});

test('updateFor sends documents only to phones that understand them', () => {
  assert.deepEqual(updateFor(docReleases, { since: 1, format: 2 }).documents, {
    'world:w': { id: 'w', name: 'W2' },
  });
  assert.deepEqual(Object.keys(updateFor(docReleases, { since: 0, format: 2 }).documents), [
    'achievements',
    'world:w',
  ]);
  assert.equal(updateFor(docReleases, { since: 2, format: 2 }).lessons.length, 1);
  assert.equal('documents' in updateFor(docReleases, { since: 0, format: 1 }), false);
});

test('changedDocuments lists only documents that differ', () => {
  const published = publishedDocuments(docReleases);
  const wanted = new Map([
    ['world:w', { name: 'W2', id: 'w' }],
    ['achievements', [{ id: 'ach.a', name: 'A, renamed' }]],
    ['skills', [{ tag: 't', name: 'T' }]],
  ]);
  assert.deepEqual(
    changedDocuments(published, wanted).map((d) => d.key),
    ['achievements', 'skills'],
  );
});
