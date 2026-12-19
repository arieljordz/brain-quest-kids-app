'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  FIRST_PATH,
  gradesName,
  worldPaths,
  pathLessonIds,
  lessonIdsByPath,
  allLessonIds,
  pathOfLesson,
  badgeWorlds,
} = require('../paths');
const { currentQuest, newlyCompletedQuests, questProgress, questsOnPath } = require('../quests');
const { achievementFacts, achievementProgress, newlyUnlocked } = require('../achievements');

const ids = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({
    id: `w.l${String(from + i).padStart(2, '0')}`,
  }));

const world = {
  id: 'w',
  grades: [1, 2],
  lessons: ids(1, 10),
  paths: [{ id: 'grades-3-4', name: 'Grades 3–4', grades: [3, 4], lessons: ids(11, 20) }],
};
const oldWorld = { id: 'old', grades: [1, 2], lessons: ids(1, 3) };
const done = (list, stars = 1) => Object.fromEntries(list.map((id) => [id, stars]));

test('gradesName names one grade or a range', () => {
  assert.equal(gradesName([1, 2]), 'Grades 1–2');
  assert.equal(gradesName([4, 3]), 'Grades 3–4');
  assert.equal(gradesName([5]), 'Grade 5');
  assert.equal(gradesName([]), '');
});

test('the first path is world.lessons, named from the world grades', () => {
  const [first, second] = worldPaths(world);
  assert.equal(first.id, FIRST_PATH);
  assert.equal(first.name, 'Grades 1–2');
  assert.equal(first.lessons.length, 10);
  assert.equal(second.id, 'grades-3-4');
  assert.equal(worldPaths(oldWorld).length, 1);
  assert.deepEqual(worldPaths(null), []);
});

test('lesson ids per path, in all, and the path of a lesson', () => {
  assert.equal(pathLessonIds(world)[0], 'w.l01');
  assert.equal(pathLessonIds(world, 'grades-3-4')[0], 'w.l11');
  assert.deepEqual(pathLessonIds(world, 'nope'), []);
  assert.equal(allLessonIds(world).length, 20);
  assert.equal(lessonIdsByPath(world)['grades-3-4'].length, 10);
  assert.equal(pathOfLesson(world, 'w.l15'), 'grades-3-4');
  assert.equal(pathOfLesson(world, 'w.l02'), FIRST_PATH);
  assert.equal(pathOfLesson(world, 'x.l01'), null);
});

test('quests count only the lessons of their own path', () => {
  const byPath = lessonIdsByPath(world);
  const keeper = { id: 'w.q3', goal: { type: 'complete_world' } };
  const champion = { id: 'w.q6', pathId: 'grades-3-4', goal: { type: 'complete_world' } };
  const firstPathDone = done(pathLessonIds(world));
  assert.deepEqual(questProgress(keeper, byPath, firstPathDone), {
    progress: 10,
    target: 10,
    done: true,
  });
  assert.deepEqual(questProgress(champion, byPath, firstPathDone), {
    progress: 0,
    target: 10,
    done: false,
  });
  // Finishing the grade 3–4 path completes only its quest.
  const secondPathDone = done(pathLessonIds(world, 'grades-3-4'));
  assert.deepEqual(
    newlyCompletedQuests([keeper, champion], byPath, secondPathDone).map((q) => q.id),
    ['w.q6'],
  );
  // One list for every quest still works as before.
  assert.equal(questProgress(keeper, pathLessonIds(world), firstPathDone).done, true);
});

test('the guide gives the next quest of the path being looked at', () => {
  const quests = [
    { id: 'w.q1' },
    { id: 'w.q2' },
    { id: 'w.q4', pathId: 'grades-3-4' },
    { id: 'w.q5', pathId: 'grades-3-4' },
  ];
  assert.deepEqual(
    questsOnPath(quests, FIRST_PATH).map((q) => q.id),
    ['w.q1', 'w.q2'],
  );
  assert.equal(currentQuest(quests, { 'w.q1': {} }, FIRST_PATH).id, 'w.q2');
  assert.equal(currentQuest(quests, {}, 'grades-3-4').id, 'w.q4');
  assert.equal(currentQuest(quests, { 'w.q1': {}, 'w.q2': {} }).id, 'w.q4');
  assert.equal(currentQuest(quests, { 'w.q1': {}, 'w.q2': {} }, FIRST_PATH), null);
});

test('a path badge needs every lesson of that path; the world badge keeps its meaning', () => {
  const hero = { id: 'ach.w-hero', rule: { type: 'world_completed', worldId: 'w' } };
  const champion = {
    id: 'ach.w-champion',
    rule: { type: 'world_completed', worldId: 'w', pathId: 'grades-3-4' },
  };
  const worlds = badgeWorlds([world, oldWorld]);
  assert.deepEqual(
    worlds.map((w) => [w.id, w.pathId, w.lessonIds.length]),
    [
      ['w', undefined, 10],
      ['w', 'grades-3-4', 10],
      ['old', undefined, 3],
    ],
  );
  const firstOnly = achievementFacts({ bestStars: done(pathLessonIds(world)), worlds });
  assert.deepEqual(
    newlyUnlocked([hero, champion], firstOnly).map((a) => a.id),
    ['ach.w-hero'],
  );
  const someSecond = achievementFacts({
    bestStars: done(pathLessonIds(world, 'grades-3-4').slice(0, 4)),
    worlds,
  });
  assert.deepEqual(achievementProgress(champion, someSecond, worlds), {
    progress: 4,
    target: 10,
    done: false,
  });
  const secondOnly = achievementFacts({
    bestStars: done(pathLessonIds(world, 'grades-3-4')),
    worlds,
  });
  assert.deepEqual(
    newlyUnlocked([hero, champion], secondOnly).map((a) => a.id),
    ['ach.w-champion'],
  );
});
