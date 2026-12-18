'use strict';
/**
 * A child's saved progress: restoring it (GET /progress) and adding a finished lesson to it
 * (POST /lesson-results). The server is the authority (SRS §2): it re-checks each result against
 * the lesson content and works out stars and rewards itself with the shared rules, the same ones
 * the app uses to show rewards straight away.
 */
const mongoose = require('mongoose');
const { lessonRewards, levelChange } = require('../../../shared/rewards');
const { levelForXp } = require('../../../shared/levels');
const { newlyCompletedQuests, questProgress, questRewards } = require('../../../shared/quests');
const { retrySuccessesIn } = require('../../../shared/achievements');
const Achievement = require('../models/Achievement');
const Attempt = require('../models/Attempt');
const LearningProgress = require('../models/LearningProgress');
const QuestProgress = require('../models/QuestProgress');
const PlayerStats = require('../models/PlayerStats');
const Inventory = require('../models/Inventory');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { getLesson, getWorld } = require('../config/content');
const { findOwnChild } = require('./childService');
const { retrySuccessesOf, unlockAchievements } = require('./achievementService');

const DAY_MS = 24 * 60 * 60 * 1000;
/** Results from offline play are taken up to this old (SRS §7.3 rule 5). */
const MAX_RESULT_AGE_MS = 30 * DAY_MS;
/** A phone clock that runs a little fast isn't "the future". */
const CLOCK_SKEW_MS = 5 * 60 * 1000;
/** Time counted per activity is capped (SRS §5.5), so a phone left on the table doesn't count. */
const MAX_COUNTED_ACTIVITY_MS = 5 * 60 * 1000;
const MAX_DAYS_PLAYED = 366;

const invalid = (field, issue) =>
  ApiError.badRequest('This lesson result does not match the lesson.', [{ field, issue }]);

// ---------- reading ----------

/** Everything the app needs to restore a child (SRS §7.3 GET /progress). */
async function progressOf(childId, session = null) {
  const [stats, lessons, quests, inventory, achievements] = await Promise.all([
    PlayerStats.findOne({ childId }).session(session),
    LearningProgress.find({ childId }).sort({ lessonId: 1 }).session(session),
    QuestProgress.find({ childId }).sort({ questId: 1 }).session(session),
    Inventory.findOne({ childId }).session(session),
    Achievement.find({ childId }).sort({ unlockedAt: 1, achievementId: 1 }).session(session),
  ]);
  const retrySuccesses = await retrySuccessesOf(stats, childId, session);
  return {
    stats: {
      xp: stats?.xp ?? 0,
      level: stats?.level ?? 1,
      coins: stats?.coins ?? 0,
      totalStars: stats?.totalStars ?? 0,
      daysPlayed: stats?.daysPlayed?.length ?? 0,
      // The latest day played (YYYY-MM-DD, the phone's own date), so the app counts a new day.
      lastDayPlayed: stats?.daysPlayed?.length
        ? stats.daysPlayed[stats.daysPlayed.length - 1]
        : null,
      retrySuccesses,
    },
    lessons: lessons.map((l) => ({
      lessonId: l.lessonId,
      bestStars: l.bestStars,
      completions: l.completions,
    })),
    quests: quests.map((q) => ({
      questId: q.questId,
      progress: q.progress,
      target: q.target,
      completedAt: q.completedAt,
    })),
    achievements: achievements.map((a) => ({
      achievementId: a.achievementId,
      unlockedAt: a.unlockedAt,
    })),
    inventory: {
      owned: (inventory?.owned ?? []).map((o) => o.itemId),
      equipped: {
        hat: inventory?.equipped?.hat ?? null,
        outfit: inventory?.equipped?.outfit ?? null,
        accessory: inventory?.equipped?.accessory ?? null,
        pet: inventory?.equipped?.pet ?? null,
      },
    },
  };
}

async function getProgress(parentId, childId) {
  const child = await findOwnChild(parentId, childId);
  return progressOf(child._id);
}

// ---------- checking a result ----------

/** Throws 400 unless the result fits the lesson as it is in the content (SRS §7.3 rule 2). */
function checkResult(body, now) {
  const lesson = getLesson(body.lessonId);
  const world = lesson && getWorld(lesson.worldId);
  if (!lesson || !world?.open) throw invalid('lessonId', 'unknown lesson');

  const sent = body.activities.map((a) => a.activityId);
  if (
    sent.length !== lesson.activityIds.length ||
    sent.some((activityId, i) => activityId !== lesson.activityIds[i])
  ) {
    throw invalid('activities', "the activities don't match this lesson");
  }
  body.activities.forEach((a, i) => {
    if (a.skipped) return;
    if (typeof a.correct !== 'boolean') throw invalid(`activities.${i}.correct`, 'required');
    if (a.correct && !a.tries) throw invalid(`activities.${i}.tries`, 'required');
  });

  const startedAt = new Date(body.startedAt);
  const finishedAt = new Date(body.finishedAt);
  if (finishedAt.getTime() > now + CLOCK_SKEW_MS) throw invalid('finishedAt', 'is in the future');
  if (finishedAt.getTime() < now - MAX_RESULT_AGE_MS) {
    throw invalid('finishedAt', 'is more than 30 days ago');
  }
  if (startedAt > finishedAt) throw invalid('startedAt', 'is after finishedAt');

  return { lesson, world, startedAt, finishedAt };
}

/** The attempt's activities as stored: a wrong answer means the answer was shown (GDD §6). */
function storedActivities(activities) {
  return activities.map((a) => ({
    activityId: a.activityId,
    correct: a.skipped ? false : a.correct,
    tries: a.skipped ? 0 : (a.tries ?? 3),
    hintUsed: Boolean(a.hintUsed),
    revealed: !a.skipped && (a.revealed ?? !a.correct),
    skipped: Boolean(a.skipped),
    timeMs: a.timeMs,
  }));
}

// ---------- adding a result ----------

async function existingOutcome(childId, clientResultId) {
  const attempt = await Attempt.findOne({ childId, clientResultId });
  return attempt ? { ...attempt.outcome, progress: await progressOf(childId) } : null;
}

/**
 * Adds a finished lesson (SRS §7.3 POST /lesson-results). Sending the same `clientResultId` again
 * returns the first call's outcome with the current progress and changes nothing.
 */
async function addLessonResult(parentId, childId, body, now = Date.now()) {
  const child = await findOwnChild(parentId, childId);

  const repeat = await existingOutcome(child._id, body.clientResultId);
  if (repeat) return repeat;

  const checked = checkResult(body, now);
  const session = await mongoose.startSession();
  try {
    let outcome;
    await session.withTransaction(async () => {
      outcome = await applyResult(child._id, body, checked, session);
    });
    logger.info('lesson.result', {
      childId: child._id.toString(),
      lessonId: body.lessonId,
      stars: outcome.result.stars,
    });
    return { ...outcome, progress: await progressOf(child._id) };
  } catch (err) {
    // The same result arrived twice at once: the other request saved it.
    if (err?.code === 11000) {
      const again = await existingOutcome(child._id, body.clientResultId);
      if (again) return again;
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

/** Everything a result changes, inside one transaction (SRS §7.3 rule 4). */
async function applyResult(childId, body, { lesson, world, startedAt, finishedAt }, session) {
  const activities = storedActivities(body.activities);

  // Stars and rewards for the run, from what the child had before (shared/rewards.js).
  const before = await LearningProgress.findOne({ childId, lessonId: lesson.id }).session(session);
  const run = lessonRewards(activities, {
    bestStars: before?.bestStars ?? 0,
    completions: before?.completions ?? 0,
  });
  const accuracy = run.total > 0 ? run.firstTry / run.total : 0;

  await LearningProgress.updateOne(
    { childId, lessonId: lesson.id },
    {
      $set: { worldId: world.id, bestStars: run.bestStars, lastPlayedAt: finishedAt },
      $inc: { completions: 1 },
      $max: { bestFirstTryAccuracy: accuracy },
      $min: { firstCompletedAt: finishedAt },
    },
    { upsert: true, session },
  );

  // Quests on the lesson's world, from the child's best stars there (shared/quests.js).
  const worldLessons = await LearningProgress.find({ childId, worldId: world.id }).session(session);
  const bestStars = Object.fromEntries(worldLessons.map((l) => [l.lessonId, l.bestStars]));
  const questDocs = await QuestProgress.find({ childId, worldId: world.id }).session(session);
  const completed = Object.fromEntries(
    questDocs.filter((q) => q.completedAt).map((q) => [q.questId, true]),
  );
  const done = newlyCompletedQuests(world.quests, world.lessonIds, bestStars, completed);
  const doneIds = new Set(done.map((q) => q.id));
  for (const quest of world.quests) {
    const { progress, target } = questProgress(quest, world.lessonIds, bestStars);
    await QuestProgress.updateOne(
      { childId, questId: quest.id },
      {
        $set: {
          worldId: world.id,
          progress,
          target,
          ...(doneIds.has(quest.id) && { completedAt: finishedAt }),
        },
      },
      { upsert: true, session },
    );
  }
  const bonus = questRewards(done);

  // Items won from quests (the wardrobe comes in 4.2).
  if (bonus.itemIds.length) {
    const inventory = await Inventory.findOne({ childId }).session(session);
    const owned = new Set((inventory?.owned ?? []).map((o) => o.itemId));
    const fresh = bonus.itemIds.filter((itemId) => !owned.has(itemId));
    if (fresh.length) {
      await Inventory.updateOne(
        { childId },
        {
          $push: {
            owned: {
              $each: fresh.map((itemId) => ({ itemId, acquiredAt: finishedAt, source: 'quest' })),
            },
          },
        },
        { upsert: true, session },
      );
    }
  }

  // Stats: XP, coins, level, stars and days played.
  const stats =
    (await PlayerStats.findOne({ childId }).session(session)) ?? new PlayerStats({ childId });
  const xpGained = run.xp + bonus.xp;
  const levelUp = levelChange(stats.xp, xpGained);
  const allLessons = await LearningProgress.find({ childId }).session(session);
  stats.xp += xpGained;
  stats.coins += run.coins + bonus.coins;
  stats.level = levelForXp(stats.xp);
  stats.totalStars = allLessons.reduce((sum, l) => sum + l.bestStars, 0);
  if (!stats.daysPlayed.includes(body.localDate)) {
    stats.daysPlayed = [...stats.daysPlayed, body.localDate].sort().slice(-MAX_DAYS_PLAYED);
  }
  if (!stats.lastPlayedAt || finishedAt > stats.lastPlayedAt) stats.lastPlayedAt = finishedAt;
  stats.retrySuccesses =
    (await retrySuccessesOf(stats, childId, session)) + retrySuccessesIn(activities);
  await stats.save({ session });

  // Badges, against everything so far (their coins go on top of the stats above).
  const achievementsUnlocked = await unlockAchievements(childId, session, finishedAt);

  const outcome = {
    result: {
      stars: run.stars,
      firstTryCorrect: run.firstTry,
      rewards: { xp: run.xp, coins: run.coins },
    },
    levelUp,
    questsCompleted: done.map((q) => ({
      questId: q.id,
      rewards: { xp: q.rewards?.xp ?? 0, coins: q.rewards?.coins ?? 0 },
      ...(q.rewards?.itemId && { itemId: q.rewards.itemId }),
    })),
    achievementsUnlocked,
  };

  // Last, so a repeated result (unique index) undoes the whole transaction.
  await Attempt.create(
    [
      {
        childId,
        clientResultId: body.clientResultId,
        lessonId: lesson.id,
        worldId: world.id,
        contentVersion: body.contentVersion,
        startedAt,
        finishedAt,
        durationMs: activities.reduce(
          (sum, a) => sum + Math.min(a.timeMs, MAX_COUNTED_ACTIVITY_MS),
          0,
        ),
        activities,
        firstTryCorrect: run.firstTry,
        stars: run.stars,
        rewards: { xp: run.xp, coins: run.coins },
        outcome,
      },
    ],
    { session },
  );

  return outcome;
}

module.exports = { getProgress, addLessonResult, progressOf, MAX_RESULT_AGE_MS };
