'use strict';

/**
 * Quest progress (GDD §10). Every goal is worked out from the child's best stars on the quest's
 * world, so progress never drifts and a replay can't count twice. Only "this quest is done and its
 * reward was given" is stored, which is what makes the reward exactly-once.
 *
 * - `worldLessonIds`: the ids of the lessons on the quest's world map, in order. Goals only count
 *   these lessons.
 * - `bestStars`: lesson id → best stars for the child.
 */

const MAX_STARS = 3;

function starsOf(bestStars, id) {
  return Math.max(0, Math.min(MAX_STARS, Number(bestStars?.[id]) || 0));
}

/** How many of something the quest needs. 0 means it can't be done (e.g. a world with no lessons). */
function questTarget(quest, worldLessonIds) {
  const goal = quest?.goal ?? {};
  if (goal.type === 'complete_world') return (worldLessonIds ?? []).length;
  return Math.max(0, Number(goal.count) || 0);
}

/** `{ progress, target, done }`, with progress capped at the target for progress bars. */
function questProgress(quest, worldLessonIds, bestStars) {
  const ids = worldLessonIds ?? [];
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

/** Adds up the rewards of several quests: `{ xp, coins, itemIds }`. */
function questRewards(quests) {
  return (quests ?? []).reduce(
    (sum, q) => ({
      xp: sum.xp + (q.rewards?.xp ?? 0),
      coins: sum.coins + (q.rewards?.coins ?? 0),
      itemIds: q.rewards?.itemId ? [...sum.itemIds, q.rewards.itemId] : sum.itemIds,
    }),
    { xp: 0, coins: 0, itemIds: [] },
  );
}

/**
 * The quest the guide is giving now: the first one in content order that isn't completed, or
 * null when every quest in the world is done.
 */
function currentQuest(quests, completed = {}) {
  return (quests ?? []).find((q) => !completed?.[q.id]) ?? null;
}

module.exports = {
  questTarget,
  questProgress,
  newlyCompletedQuests,
  questRewards,
  currentQuest,
};
