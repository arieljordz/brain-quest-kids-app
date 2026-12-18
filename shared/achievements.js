'use strict';

/**
 * Achievements (GDD §11). Each badge's rule is checked against a few facts about the child,
 * worked out the same way on the phone and on the server. Badges are checked against everything
 * the child has done so far, so a badge earned before badges existed still unlocks (on the next
 * lesson). Only "this badge is unlocked and its reward was given" is stored, which makes the reward
 * exactly-once.
 */

const MAX_STARS = 3;

/** "numeria.l01" → "numeria". */
const worldOfLesson = (lessonId) => String(lessonId).split('.')[0];

/** Activities answered correctly on the third try ("Never Give Up"). */
function retrySuccessesIn(activities) {
  return (activities ?? []).filter((a) => a && !a.skipped && a.correct && (a.tries ?? 0) >= 3)
    .length;
}

/**
 * The facts badges are checked against.
 * - `bestStars`: lesson id → best stars (a finished lesson always has at least 1).
 * - `worlds`: `[{ id, lessonIds }]`, for "finish every lesson in a world".
 * - `level`, `daysPlayed`, `itemsPurchased` (bought in the shop, not quest prizes),
 *   `retrySuccesses`: counts.
 */
function achievementFacts({
  bestStars = {},
  worlds = [],
  level = 1,
  daysPlayed = 0,
  itemsPurchased = 0,
  retrySuccesses = 0,
} = {}) {
  const finished = Object.entries(bestStars).filter(([, s]) => Number(s) > 0);
  const stars = finished.map(([, s]) => Math.min(MAX_STARS, Number(s)));
  return {
    lessons_completed: finished.length,
    stars_total: stars.reduce((t, s) => t + s, 0),
    perfect_lessons: stars.filter((s) => s === MAX_STARS).length,
    days_played: Number(daysPlayed) || 0,
    level_reached: Number(level) || 1,
    worlds_played: new Set(finished.map(([id]) => worldOfLesson(id))).size,
    items_purchased: Number(itemsPurchased) || 0,
    retry_success: Number(retrySuccesses) || 0,
    // World id → finished lessons on its map.
    finishedIn: Object.fromEntries(
      worlds.map((w) => [
        w.id,
        (w.lessonIds ?? []).filter((id) => Number(bestStars[id]) > 0).length,
      ]),
    ),
    worldsCompleted: new Set(
      worlds
        .filter((w) => w.lessonIds?.length && w.lessonIds.every((id) => Number(bestStars[id]) > 0))
        .map((w) => w.id),
    ),
  };
}

/**
 * `{ progress, target }` toward a badge, with progress capped at the target, for the trophy room
 * ("12 / 25"). A world badge counts that world's finished lessons.
 */
function achievementProgress(achievement, facts, worlds = []) {
  const rule = achievement?.rule ?? {};
  if (rule.type === 'world_completed') {
    if (facts.worldsCompleted.has(rule.worldId)) return { progress: 1, target: 1, done: true };
    const world = worlds.find((w) => w.id === rule.worldId);
    const target = world?.lessonIds?.length ?? 0;
    const progress = facts.finishedIn?.[rule.worldId] ?? 0;
    return { progress: Math.min(progress, target), target, done: false };
  }
  const target = Math.max(1, Number(rule.count) || 0);
  const have = Number(facts[rule.type]) || 0;
  return { progress: Math.min(have, target), target, done: have >= target };
}

/** Badges not yet unlocked whose rule the facts now meet, in content order. */
function newlyUnlocked(achievements, facts, unlocked = {}) {
  const has = (id) => (unlocked instanceof Set ? unlocked.has(id) : Boolean(unlocked?.[id]));
  return (achievements ?? []).filter((a) => !has(a.id) && achievementProgress(a, facts).done);
}

/** The XP and coins the badges give together. */
function achievementRewards(achievements) {
  return (achievements ?? []).reduce(
    (t, a) => ({ xp: t.xp + (a.rewards?.xp ?? 0), coins: t.coins + (a.rewards?.coins ?? 0) }),
    { xp: 0, coins: 0 },
  );
}

module.exports = {
  achievementFacts,
  achievementProgress,
  achievementRewards,
  newlyUnlocked,
  retrySuccessesIn,
  worldOfLesson,
};
