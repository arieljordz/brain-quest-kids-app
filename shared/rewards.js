'use strict';

const { levelForXp } = require('./levels');
const { lessonScore, starsFor } = require('./stars');

/** The rewards table (GDD §8): XP only. */
const REWARDS = {
  firstTry: 10, // activity right on the 1st try
  laterTry: 5, // right on the 2nd or 3rd try
  revealed: 2, // the answer was shown
  lessonFirstTime: 20,
  lessonReplay: 10,
  quest: 50,
};

/**
 * One activity's XP. Activities the app couldn't show (`skipped`) give nothing and cost
 * nothing.
 */
function activityXp(attempt) {
  if (!attempt || attempt.skipped) return 0;
  if (attempt.correct === true) return attempt.tries === 1 ? REWARDS.firstTry : REWARDS.laterTry;
  return REWARDS.revealed;
}

/**
 * Everything a finished lesson run gives.
 *
 * - `attempts`: the run's activities (`{ correct, tries, skipped? }`).
 * - `previous`: what the player had before this run: `{ bestStars, completions }` for this
 *   lesson (missing or 0 completions means it's the first time).
 *
 * Returns the stars, the XP with a breakdown, and the lesson's new best stars.
 */
function lessonRewards(attempts, previous = {}) {
  const score = lessonScore(attempts);
  const stars = starsFor(score.firstTry, score.total);
  const previousBest = Math.max(0, previous.bestStars ?? 0);
  const firstTime = !(previous.completions > 0);

  const activities = (attempts ?? []).reduce((sum, a) => sum + activityXp(a), 0);
  const completion = firstTime ? REWARDS.lessonFirstTime : REWARDS.lessonReplay;

  return {
    ...score,
    stars,
    newStars: Math.max(0, stars - previousBest),
    bestStars: Math.max(previousBest, stars),
    firstTime,
    xp: activities + completion,
    breakdown: { activities, completion },
  };
}

/** The level before and after adding `xpGained`; `levelUp` is null if it didn't change. */
function levelChange(xpBefore, xpGained) {
  const from = levelForXp(xpBefore);
  const to = levelForXp(xpBefore + xpGained);
  return to > from ? { from, to } : null;
}

module.exports = { REWARDS, activityXp, lessonRewards, levelChange };
