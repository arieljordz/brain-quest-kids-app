import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  CHECK_AGAIN_MS,
  CONTENT_FORMAT,
  applyUpdate,
  cleanAchievements,
  cleanLesson,
  cleanQuests,
  cleanWorld,
  isDue,
  startingState,
} from '../src/content/logic.js';

const packs = new URL('../../content/sample/packs/', import.meta.url);
const readLesson = (id) =>
  JSON.parse(readFileSync(new URL(`${id.split('.')[0]}/lessons/${id}.json`, packs), 'utf8'));
const l01 = readLesson('numeria.l01');
const readJson = (file) => JSON.parse(readFileSync(new URL(file, packs), 'utf8'));
const world = readJson('numeria/world.json');
const quests = readJson('numeria/quests.json');
const badges = readJson('../global/achievements.json');
const bundledDocs = { 'world:numeria': world, 'quests:numeria': quests, achievements: badges };
const bundled = {
  lesson: (id) => (id === 'numeria.l01' ? l01 : null),
  document: (key) => bundledDocs[key] ?? null,
};

test('every lesson built into the app passes the phone’s check', () => {
  let count = 0;
  for (const world of readdirSync(packs)) {
    for (const file of readdirSync(new URL(`${world}/lessons/`, packs))) {
      const lesson = readLesson(file.replace('.json', ''));
      assert.equal(cleanLesson(lesson, lesson), lesson, lesson.id);
      count += 1;
    }
  }
  assert.ok(count >= 40);
});

test('a fixed lesson is used; damaged or unknown ones are not', () => {
  const fixed = { ...l01, title: 'Counting to 20, fixed' };
  assert.equal(cleanLesson(fixed, l01), fixed);

  const broken = [
    null,
    { ...l01, id: 'numeria.l99' },
    { ...l01, worldId: 'letterwood' },
    { ...l01, title: '' },
    { ...l01, goal: undefined },
    { ...l01, format: CONTENT_FORMAT + 1 },
    { ...l01, activities: [] },
    { ...l01, activities: [{ ...l01.activities[0], type: 'pool' }] },
    { ...l01, activities: [{ ...l01.activities[0], id: 'letterwood.l01.a01' }] },
    { ...l01, activities: [l01.activities[0], l01.activities[0]] },
    { ...l01, activities: [{ ...l01.activities[0], prompt: {} }] },
    { ...l01, activities: [{ ...l01.activities[0], answer: 'nope' }] },
  ];
  for (const lesson of broken) assert.equal(cleanLesson(lesson, l01), null);
  assert.equal(cleanLesson(fixed, null), null);
});

test('a world may change its text, colors and map spots, never its lessons', () => {
  const renamed = {
    ...world,
    name: 'Numeria Isle',
    theme: { ...world.theme, primaryColor: '#112233' },
  };
  assert.equal(cleanWorld(renamed, world), renamed);
  const moved = { ...world, lessons: world.lessons.map((l) => ({ ...l, x: 0.5 })) };
  assert.equal(cleanWorld(moved, world), moved);

  const broken = [
    null,
    { ...world, id: 'letterwood' },
    { ...world, name: '' },
    { ...world, guide: {} },
    { ...world, theme: { ...world.theme, primaryColor: 'red' } },
    { ...world, lessons: world.lessons.slice(1) },
    { ...world, lessons: [...world.lessons].reverse() },
    { ...world, lessons: [...world.lessons, { id: 'numeria.l99', x: 0.5, y: 0.5 }] },
    { ...world, lessons: world.lessons.map((l) => ({ ...l, x: 4 })) },
    { ...world, paths: [] },
  ];
  for (const w of broken) assert.equal(cleanWorld(w, world), null);
  assert.equal(cleanWorld(world, null), null);
});

test('quests and badges keep their IDs; their text and numbers may change', () => {
  const easier = quests.map((q) => ({ ...q, title: `${q.title}!` }));
  assert.equal(cleanQuests(easier, quests), easier);
  assert.equal(cleanQuests(quests.slice(1), quests), null);
  assert.equal(
    cleanQuests(
      [{ ...quests[0], goal: { type: 'complete_lessons', count: 0 } }, ...quests.slice(1)],
      quests,
    ),
    null,
  );
  assert.equal(cleanQuests('x', quests), null);

  const renamed = badges.map((b) => ({ ...b, name: `${b.name}!` }));
  assert.equal(cleanAchievements(renamed, badges), renamed);
  assert.equal(cleanAchievements([...badges, { ...badges[0], id: 'ach.new' }], badges), null);
  assert.equal(cleanAchievements([{ ...badges[0], rule: null }, ...badges.slice(1)], badges), null);
});

test('a download adds the changed lessons and moves the release on', () => {
  const fixed = { ...l01, title: 'Counting to 20, fixed' };
  const saved = { release: 1, lessons: {} };
  const next = applyUpdate(saved, { release: 2, lessons: [fixed] }, bundled);
  assert.deepEqual(next, { release: 2, lessons: { 'numeria.l01': fixed }, documents: {} });

  // A damaged lesson is skipped; the phone keeps what it had.
  const kept = applyUpdate(next, { release: 3, lessons: [{ ...l01, title: '' }] }, bundled);
  assert.deepEqual(kept, { release: 3, lessons: { 'numeria.l01': fixed }, documents: {} });

  // Nothing new.
  assert.deepEqual(applyUpdate(next, { release: 2, lessons: [] }, bundled), next);

  // A server behind the phone sent every lesson: they replace the saved ones.
  assert.deepEqual(applyUpdate(next, { release: 1, lessons: [l01] }, bundled), {
    release: 1,
    lessons: { 'numeria.l01': l01 },
    documents: {},
  });

  // Answers the phone can't use change nothing.
  for (const bad of [null, {}, { release: -1, lessons: [] }, { release: 2, lessons: 'x' }]) {
    assert.equal(applyUpdate(next, bad, bundled), null);
  }
});

test('a download keeps the worlds, quests and badges that pass their check', () => {
  const renamed = { ...world, name: 'Numeria Isle' };
  const answer = {
    release: 2,
    lessons: [],
    documents: {
      'world:numeria': renamed,
      'quests:numeria': quests.slice(1), // a quest missing: skipped
      achievements: badges,
      skills: [{ tag: 't', name: 'T' }], // not shown by the app: skipped
      'world:atlantis': renamed, // not built in: skipped
    },
  };
  const next = applyUpdate({ release: 1, lessons: {}, documents: {} }, answer, bundled);
  assert.deepEqual(next.documents, { 'world:numeria': renamed, achievements: badges });
  // A phone saved before documents existed (no documents field) still updates.
  assert.deepEqual(
    applyUpdate({ release: 1, lessons: {} }, answer, bundled).documents,
    next.documents,
  );
});

test('a newer app build drops content saved from an older release', () => {
  assert.deepEqual(startingState(undefined, 3), { release: 3, lessons: {}, documents: {} });
  assert.deepEqual(startingState({ release: 2, lessons: { a: 1 }, documents: { b: 2 } }, 3), {
    release: 3,
    lessons: {},
    documents: {},
  });
  assert.deepEqual(startingState({ release: 4, lessons: { a: 1 }, documents: { b: 2 } }, 3), {
    release: 4,
    lessons: { a: 1 },
    documents: { b: 2 },
  });
  // Saved by a 6.7a/6.7b app: no documents yet.
  assert.deepEqual(startingState({ release: 4, lessons: { a: 1 } }, 3).documents, {});
});

test('the phone asks again after a while, not on every return', () => {
  const now = 1_000_000_000;
  assert.ok(isDue(0, now));
  assert.ok(!isDue(now - 60_000, now));
  assert.ok(isDue(now - CHECK_AGAIN_MS, now));
});
