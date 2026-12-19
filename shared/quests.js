'use strict';

/**
 * Quest progress (GDD §10). Every goal is worked out from the player's best stars on the quest's
 * world, so progress never drifts and a replay can't count twice. Only "this quest is done and its
 * reward was given" is stored, which is what makes the reward exactly-once.
 *
 * - `worldLessonIds`: the ids of the lessons the quest counts, in map order. Either one list for
 *   every quest, or path id → list (shared/paths.js lessonIdsByPath), when each quest counts only
 *   the lessons of its own path (its `pathId`, or the first path).
 * - `bestStars`: lesson id → best stars for the player.
 */

const MAX_STARS = 3;
const FIRST_PATH = 'main';

/** The lesson ids one quest counts. */
function lessonIdsFor(quest, worldLessonIds) {
  if (Array.isArray(worldLessonIds)) return worldLessonIds;
  return worldLessonIds?.[quest?.pathId || FIRST_PATH] ?? [];
}

function starsOf(bestStars, id) {
  return Math.max(0, Math.min(MAX_STARS, Number(bestStars?.[id]) || 0));
}

/** How many of something the quest needs. 0 means it can't be done (e.g. a world with no lessons). */
function questTarget(quest, worldLessonIds) {
  const goal = quest?.goal ?? {};
  if (goal.type === 'complete_world') return lessonIdsFor(quest, worldLessonIds).length;
  return Math.max(0, Number(goal.count) || 0);
}

/** `{ progress, target, done }`, with progress capped at the target for progress bars. */
function questProgress(quest, worldLessonIds, bestStars) {
  const ids = lessonIdsFor(quest, worldLessonIds);
  const stars = ids.map((id) => starsOf(bestStars, id));
  let count;
  switch (quest?.goal?.type) {
    case 'complete_lessons':
    case 'complete_world':
      count = stars.filter((s) => s >= 1).length;
      break;
    case 'earn_stars':
      count = stars.reduce((sum, s) => sum + s, 0);
      break;
    case 'perfect_lessons':
      count = stars.filter((s) => s === MAX_STARS).length;
      break;
    default:
      count = 0;
  }
  const target = questTarget(quest, ids);
  return { progress: Math.min(count, target), target, done: target > 0 && count >= target };
}

/** Quests that are done now but whose reward hasn't been given yet, in content order. */
function newlyCompletedQuests(quests, worldLessonIds, bestStars, completed = {}) {
  return (quests ?? []).filter(
    (q) => !completed?.[q.id] && questProgress(q, worldLessonIds, bestStars).done,
  );
}

/** The XP several quests give together. */
function questXp(quests) {
  return (quests ?? []).reduce((sum, q) => sum + (q.rewards?.xp ?? 0), 0);
}

/**
 * The quest the guide is giving now: the first one in content order that isn't completed, or
 * null when every quest in the world is done. Pass `pathId` to look only at one path's quests.
 */
function currentQuest(quests, completed = {}, pathId) {
  const onPath = pathId === undefined ? quests : questsOnPath(quests, pathId);
  return (onPath ?? []).find((q) => !completed?.[q.id]) ?? null;
}

/** The quests for one path of a world: those with that `pathId`, or none for the first path. */
function questsOnPath(quests, pathId) {
  return (quests ?? []).filter((q) => (q.pathId || FIRST_PATH) === (pathId || FIRST_PATH));
}

module.exports = {
  questTarget,
  questProgress,
  newlyCompletedQuests,
  questXp,
  currentQuest,
  questsOnPath,
};
