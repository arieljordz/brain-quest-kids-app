'use strict';

/**
 * World paths (Phase 6.3a). A world's map can hold more than one path of lessons, e.g. grades 1–2
 * and grades 3–4, shown as tabs. `world.lessons` is always the first path, so progress, quests and
 * badges from before paths existed keep their meaning; `world.paths` lists any more. Each path
 * starts open and unlocks lesson by lesson on its own.
 */

/** The id the first path (`world.lessons`) goes by. Quests and badges leave pathId out for it. */
const FIRST_PATH = 'main';

/** "Grades 1–2", "Grade 3" */
function gradesName(grades) {
  const g = [...(grades ?? [])].sort((a, b) => a - b);
  if (!g.length) return '';
  return g.length === 1 ? `Grade ${g[0]}` : `Grades ${g[0]}–${g[g.length - 1]}`;
}

/** A world's paths in map order: `[{ id, name, grades, lessons }]`, the first path first. */
function worldPaths(world) {
  if (!world) return [];
  const first = {
    id: FIRST_PATH,
    name: gradesName(world.grades),
    grades: world.grades ?? [],
    lessons: world.lessons ?? [],
  };
  return [first, ...(world.paths ?? [])];
}

/** The lesson ids of one path in map order; the first path when `pathId` is missing. */
function pathLessonIds(world, pathId) {
  const path = worldPaths(world).find((p) => p.id === (pathId || FIRST_PATH));
  return path ? path.lessons.map((l) => l.id) : [];
}

/** Path id → its lesson ids, for quest goals. */
function lessonIdsByPath(world) {
  return Object.fromEntries(worldPaths(world).map((p) => [p.id, p.lessons.map((l) => l.id)]));
}

/** Every lesson id in the world, path by path. */
function allLessonIds(world) {
  return worldPaths(world).flatMap((p) => p.lessons.map((l) => l.id));
}

/** The id of the path a lesson is on, or null if it isn't on the world's map. */
function pathOfLesson(world, lessonId) {
  return worldPaths(world).find((p) => p.lessons.some((l) => l.id === lessonId))?.id ?? null;
}

/**
 * The entries badges are checked against: one per path, `{ id, pathId?, lessonIds }`. The first
 * path keeps the plain world id so "finish every lesson in a world" badges mean what they did.
 */
function badgeWorlds(worlds) {
  return (worlds ?? []).flatMap((w) =>
    worldPaths(w).map((p) => ({
      id: w.id,
      ...(p.id === FIRST_PATH ? {} : { pathId: p.id }),
      lessonIds: p.lessons.map((l) => l.id),
    })),
  );
}

module.exports = {
  FIRST_PATH,
  gradesName,
  worldPaths,
  pathLessonIds,
  lessonIdsByPath,
  allLessonIds,
  pathOfLesson,
  badgeWorlds,
};
