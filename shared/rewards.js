'use strict';

const { levelForXp } = require('./levels');
const { lessonScore, starsFor } = require('./stars');

/** The rewards table (GDD §8). */
const REWARDS = {
  firstTry: { xp: 10, coins: 1 }, // activity right on the 1st try
  laterTry: { xp: 5, coins: 0 }, // right on the 2nd or 3rd try
  revealed: { xp: 2, coins: 0 }, // the answer was shown
  lessonFirstTime: { xp: 20, coins: 10 },
  lessonReplay: { xp: 10, coins: 2 },
  newStarCoins: 5, // each star above the lesson's previous best
  quest: { xp: 50, coins: 30 },
  achievementCoins: 25,
};

const NONE = { xp: 0, coins: 0 };

/**
 * One activity's rewards. Activities the app couldn't show (`skipped`) give nothing and cost
 * nothing.
 */
function activityRewards(attempt) {
  if (!attempt || attempt.skipped) return NONE;
  if (attempt.correct === true) return attempt.tries === 1 ? REWARDS.firstTry : REWARDS.laterTry;
  return REWARDS.revealed;
}

/**
 * Everything a finished lesson run gives.
 *
 * - `attempts`: the run's activities (`{ correct, tries, skipped? }`).
 * - `previous`: what the child had before this run: `{ bestStars, completions }` for this lesson
 *   (missing or 0 completions means it's the first time).
 *
 * Returns the stars, the XP and coins with a breakdown, and the lesson's new best stars.
 */
function lessonRewards(attempts, previous = {}) {
  const score = lessonScore(attempts);
  const stars = starsFor(score.firstTry, score.total);
  const previousBest = Math.max(0, previous.bestStars ?? 0);
  const firstTime = !(previous.completions > 0);

  const activities = (attempts ?? []).reduce(
    (sum, a) => {
      const r = activityRewards(a);
      return { xp: sum.xp + r.xp, coins: sum.coins + r.coins };
    },
    { xp: 0, coins: 0 },
  );
  const completion = firstTime ? REWARDS.lessonFirstTime : REWARDS.lessonReplay;
  const newStars = Math.max(0, stars - previousBest);
  const starCoins = newStars * REWARDS.newStarCoins;

  return {
    ...score,
    stars,
    newStars,
    bestStars: Math.max(previousBest, stars),
    firstTime,
    xp: activities.xp + completion.xp,
    coins: activities.coins + completion.coins + starCoins,
    breakdown: { activities, completion, starCoins },
  };
}

/** The level before and after adding `xpGained`; `levelUp` is null if it didn't change. */
function levelChange(xpBefore, xpGained) {
  const from = levelForXp(xpBefore);
  const to = levelForXp(xpBefore + xpGained);
  return to > from ? { from, to } : null;
}

module.exports = { REWARDS, activityRewards, lessonRewards, levelChange };
