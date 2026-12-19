'use strict';

/**
 * Achievements (GDD §11). Each badge's rule is checked against a few facts about the player.
 * Badges are checked against everything played so far, so a badge added in a new version still
 * unlocks (on the next lesson). Only "this badge is unlocked" is stored, so each badge pops up
 * once. Badges are their own reward: they give no XP.
 */

const MAX_STARS = 3;

/** "numeria.l01" → "numeria". */
const worldOfLesson = (lessonId) => String(lessonId).split('.')[0];

/** The key a world (or one of its paths) has in finishedIn and worldsCompleted. */
const worldKey = (worldId, pathId) => (pathId ? `${worldId}/${pathId}` : worldId);

/** Activities answered correctly on the third try ("Never Give Up"). */
function retrySuccessesIn(activities) {
  return (activities ?? []).filter((a) => a && !a.skipped && a.correct && (a.tries ?? 0) >= 3)
    .length;
}

/**
 * The facts badges are checked against.
 * - `bestStars`: lesson id → best stars (a finished lesson always has at least 1).
 * - `worlds`: `[{ id, pathId?, lessonIds }]`, for "finish every lesson in a world" (or in one of
 *   its paths: shared/paths.js badgeWorlds gives one entry per path).
 * - `level`, `daysPlayed`, `retrySuccesses`: counts.
 */
function achievementFacts({
  bestStars = {},
  worlds = [],
  level = 1,
  daysPlayed = 0,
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
    retry_success: Number(retrySuccesses) || 0,
    // World id (or "world/path") → finished lessons on it.
    finishedIn: Object.fromEntries(
      worlds.map((w) => [
        worldKey(w.id, w.pathId),
        (w.lessonIds ?? []).filter((id) => Number(bestStars[id]) > 0).length,
      ]),
    ),
    worldsCompleted: new Set(
      worlds
        .filter((w) => w.lessonIds?.length && w.lessonIds.every((id) => Number(bestStars[id]) > 0))
        .map((w) => worldKey(w.id, w.pathId)),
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
    const key = worldKey(rule.worldId, rule.pathId);
    if (facts.worldsCompleted.has(key)) return { progress: 1, target: 1, done: true };
    const world = worlds.find((w) => worldKey(w.id, w.pathId) === key);
    const target = world?.lessonIds?.length ?? 0;
    const progress = facts.finishedIn?.[key] ?? 0;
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

module.exports = {
  achievementFacts,
  achievementProgress,
  newlyUnlocked,
  retrySuccessesIn,
  worldOfLesson,
};
