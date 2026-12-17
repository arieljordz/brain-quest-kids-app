'use strict';

/**
 * Map node states (GDD §7). Within a world, the first node is always open and each next node
 * unlocks when the one before it has at least 1 star, i.e. it has been finished. Unlocks are
 * worked out from best stars, never stored (SRS §5.6).
 */
const LOCKED = 'locked';
const AVAILABLE = 'available';
const COMPLETED = 'completed';
const MAX_STARS_PER_LESSON = 3;

/**
 * One entry per lesson id, in map order: `{ id, state, stars }`.
 * `bestStars` maps a lesson id to its best stars (missing or 0 = not finished).
 */
function nodeStates(lessonIds, bestStars = {}) {
  let previousDone = true; // the first node is always open
  return (lessonIds ?? []).map((id) => {
    const stars = Math.max(0, Math.min(MAX_STARS_PER_LESSON, Number(bestStars[id]) || 0));
    const state = stars >= 1 ? COMPLETED : previousDone ? AVAILABLE : LOCKED;
    // Only a finished node opens the next one: a finished node after a locked one (old data,
    // reordered content) still opens what follows it.
    previousDone = stars >= 1;
    return { id, state, stars };
  });
}

/**
 * Where the child's avatar stands: the first node they can play but haven't finished, or the
 * last node if they've finished them all. -1 for an empty map.
 */
function currentNodeIndex(nodes) {
  if (!nodes?.length) return -1;
  const next = nodes.findIndex((n) => n.state === AVAILABLE);
  return next === -1 ? nodes.length - 1 : next;
}

/** A world's totals for the world select card. */
function worldSummary(nodes) {
  const list = nodes ?? [];
  return {
    stars: list.reduce((sum, n) => sum + n.stars, 0),
    maxStars: list.length * MAX_STARS_PER_LESSON,
    lit: list.filter((n) => n.state === COMPLETED).length,
    total: list.length,
  };
}

module.exports = {
  LOCKED,
  AVAILABLE,
  COMPLETED,
  MAX_STARS_PER_LESSON,
  nodeStates,
  currentNodeIndex,
  worldSummary,
};
