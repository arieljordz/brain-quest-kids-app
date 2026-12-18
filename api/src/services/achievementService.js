'use strict';
/**
 * Unlocking badges (GDD §11, SRS §7.3). Run inside the transaction of each lesson result and each
 * purchase, against everything the child has done so far, so a badge earned before badges existed
 * unlocks on the next lesson. A badge's reward is given in the same transaction that stores it,
 * and the unique index on { childId, achievementId } makes that exactly-once.
 */
const {
  achievementFacts,
  achievementRewards,
  newlyUnlocked,
} = require('../../../shared/achievements');
const { levelForXp } = require('../../../shared/levels');
const Achievement = require('../models/Achievement');
const Attempt = require('../models/Attempt');
const Inventory = require('../models/Inventory');
const LearningProgress = require('../models/LearningProgress');
const PlayerStats = require('../models/PlayerStats');
const { ACHIEVEMENTS, listWorlds } = require('../config/content');

/** Answers right on the third try in all the child's stored attempts (for children from before 4.3). */
async function countRetrySuccesses(childId, session = null) {
  const [row] = await Attempt.aggregate([
    { $match: { childId } },
    { $unwind: '$activities' },
    {
      $match: {
        'activities.correct': true,
        'activities.skipped': { $ne: true },
        'activities.tries': { $gte: 3 },
      },
    },
    { $count: 'n' },
  ]).session(session);
  return row?.n ?? 0;
}

/** The child's stored count, or (from before 4.3) the count worked out from their attempts. */
async function retrySuccessesOf(stats, childId, session = null) {
  return stats?.retrySuccesses ?? countRetrySuccesses(childId, session);
}

/**
 * Unlocks every badge the child now meets and gives its reward. Returns the ids unlocked, in
 * content order. Reads one at a time: a transaction can't run two reads at once.
 */
async function unlockAchievements(childId, session, at = new Date()) {
  const lessons = await LearningProgress.find({ childId }).session(session);
  const stats = await PlayerStats.findOne({ childId }).session(session);
  const inventory = await Inventory.findOne({ childId }).session(session);
  const have = await Achievement.find({ childId }).session(session);

  const facts = achievementFacts({
    bestStars: Object.fromEntries(lessons.map((l) => [l.lessonId, l.bestStars])),
    worlds: listWorlds(),
    level: levelForXp(stats?.xp ?? 0),
    daysPlayed: stats?.daysPlayed?.length ?? 0,
    itemsPurchased: (inventory?.owned ?? []).filter((o) => o.source === 'shop').length,
    retrySuccesses: await retrySuccessesOf(stats, childId, session),
  });
  const fresh = newlyUnlocked(ACHIEVEMENTS, facts, new Set(have.map((a) => a.achievementId)));
  if (!fresh.length) return [];

  await Achievement.insertMany(
    fresh.map((a) => ({ childId, achievementId: a.id, unlockedAt: at })),
    { session },
  );
  const bonus = achievementRewards(fresh);
  if (bonus.xp || bonus.coins) {
    const xp = (stats?.xp ?? 0) + bonus.xp;
    await PlayerStats.updateOne(
      { childId },
      { $inc: { xp: bonus.xp, coins: bonus.coins }, $set: { level: levelForXp(xp) } },
      { upsert: true, session },
    );
  }
  return fresh.map((a) => a.id);
}

module.exports = { unlockAchievements, retrySuccessesOf };
