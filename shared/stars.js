'use strict';

/**
 * Stars per lesson (GDD §6): based on first-try accuracy, the activities answered correctly on
 * the first try divided by the number of activities.
 *
 *   3 stars  90% or more
 *   2 stars  70–89%
 *   1 star   lesson finished (any score)
 *
 * Finishing always earns at least one star, so every child can move on.
 */
const MIN_STARS = 1;
const MAX_STARS = 3;

/** A finished activity that the child got right on their first try. */
function isFirstTry(attempt) {
  return Boolean(attempt) && attempt.correct === true && attempt.tries === 1;
}

/**
 * Counts a lesson's attempts. Activities the app couldn't show (`skipped`) don't count either
 * way: it isn't the child's fault.
 */
function lessonScore(attempts) {
  const counted = (attempts ?? []).filter((a) => a && !a.skipped);
  return {
    total: counted.length,
    firstTry: counted.filter(isFirstTry).length,
    correct: counted.filter((a) => a.correct === true).length,
  };
}

/** Stars for `firstTry` first-try answers out of `total` activities. Whole numbers only, so 9 of 10 is exactly 90%. */
function starsFor(firstTry, total) {
  if (!(total > 0)) return MIN_STARS;
  if (firstTry * 10 >= total * 9) return 3;
  if (firstTry * 10 >= total * 7) return 2;
  return MIN_STARS;
}

/** Stars for a finished lesson's attempts. */
function lessonStars(attempts) {
  const { firstTry, total } = lessonScore(attempts);
  return starsFor(firstTry, total);
}

module.exports = {
  MIN_STARS,
  MAX_STARS,
  isFirstTry,
  lessonScore,
  starsFor,
  lessonStars,
};
