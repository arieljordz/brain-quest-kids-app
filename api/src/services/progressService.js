'use strict';
/**
 * Anonymous play results (SRS §7). The phone keeps the player's progress and works out rewards
 * itself; it sends each finished lesson here so the owner can see how the game is played (6.0b).
 * The server never needs to answer for play to go on.
 *
 * A result is re-checked against the lesson as it is in the content or any published release of
 * it (Phase 6.7a: a phone may still have an older version), and the stars are worked out
 * here with the shared rules, so only real lessons and possible scores are stored. Each install
 * counts once per lesson ("crystal"), however often it is replayed.
 */
const mongoose = require('mongoose');
const { lessonScore, starsFor } = require('../../../shared/stars');
const Install = require('../models/Install');
const LessonResult = require('../models/LessonResult');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { ACHIEVEMENT_IDS, getLesson, getWorld, questWorldOf } = require('../config/content');
const contentService = require('./contentService');

const DAY_MS = 24 * 60 * 60 * 1000;
/** Results from offline play are taken up to this old. */
const MAX_RESULT_AGE_MS = 90 * DAY_MS;
/** A phone clock that runs a little fast isn't "the future". */
const CLOCK_SKEW_MS = 5 * 60 * 1000;
/** Time counted per activity is capped, so a phone left on the table doesn't count. */
const MAX_COUNTED_ACTIVITY_MS = 5 * 60 * 1000;

const invalid = (field, issue) =>
  ApiError.badRequest('This lesson result does not match the lesson.', [{ field, issue }]);

/** Throws 400 unless the result fits the lesson as it is in the content. */
function checkResult(body, now) {
  const lesson = getLesson(body.lessonId);
  const world = lesson && getWorld(lesson.worldId);
  if (!lesson || !world?.open) throw invalid('lessonId', 'unknown lesson');

  const sent = body.activities.map((a) => a.activityId);
  if (!contentService.acceptsActivities(lesson.id, sent)) {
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
    throw invalid('finishedAt', 'is more than 90 days ago');
  }
  if (startedAt > finishedAt) throw invalid('startedAt', 'is after finishedAt');

  return { lesson, world, startedAt, finishedAt };
}

/** The run's activities as stored: a wrong answer means the answer was shown (GDD §6). */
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

/** Only quests and badges that exist in the content are kept. */
const knownQuests = (ids) => [...new Set(ids)].filter((id) => questWorldOf(id));
const knownBadges = (ids) => [...new Set(ids)].filter((id) => ACHIEVEMENT_IDS.has(id));

/**
 * Stores a finished lesson for an install. Returns `{ saved }`: false when the same result
 * (same `clientResultId`) was already stored, which changes nothing.
 */
async function addLessonResult(installId, body, now = Date.now()) {
  if (await LessonResult.exists({ installId, clientResultId: body.clientResultId })) {
    return { saved: false };
  }
  await contentService.ensureFresh();
  const checked = checkResult(body, now);
  const session = await mongoose.startSession();
  try {
    let stars;
    await session.withTransaction(async () => {
      stars = await applyResult(installId, body, checked, session);
    });
    logger.info('lesson.result', { lessonId: body.lessonId, stars });
    return { saved: true };
  } catch (err) {
    // The same result arrived twice at once: the other request saved it.
    if (err?.code === 11000) return { saved: false };
    throw err;
  } finally {
    await session.endSession();
  }
}

/** Everything a result changes, inside one transaction. Returns the run's stars. */
async function applyResult(installId, body, { lesson, world, startedAt, finishedAt }, session) {
  const activities = storedActivities(body.activities);
  const score = lessonScore(activities);
  const stars = starsFor(score.firstTry, score.total);
  const durationMs = activities.reduce(
    (sum, a) => sum + Math.min(a.timeMs, MAX_COUNTED_ACTIVITY_MS),
    0,
  );

  await LessonResult.create(
    [
      {
        installId,
        clientResultId: body.clientResultId,
        lessonId: lesson.id,
        worldId: world.id,
        contentVersion: body.contentVersion,
        appVersion: body.appVersion,
        startedAt,
        finishedAt,
        localDate: body.localDate,
        durationMs,
        activities,
        firstTryCorrect: score.firstTry,
        stars,
      },
    ],
    { session },
  );

  const install =
    (await Install.findOne({ installId }).session(session)) ??
    new Install({
      installId,
      firstSeenAt: finishedAt,
      lastPlayedAt: finishedAt,
      appVersion: body.appVersion,
      level: 1,
    });
  const known = install.lessons.find((l) => l.lessonId === lesson.id);
  if (known) {
    known.bestStars = Math.max(known.bestStars, stars);
    known.completions += 1;
    if (finishedAt < known.firstCompletedAt) known.firstCompletedAt = finishedAt;
  } else {
    install.lessons.push({
      lessonId: lesson.id,
      bestStars: stars,
      completions: 1,
      firstCompletedAt: finishedAt,
    });
  }
  // Results can arrive out of order (offline play): keep the latest of everything.
  if (finishedAt >= install.lastPlayedAt) {
    install.lastPlayedAt = finishedAt;
    install.appVersion = body.appVersion;
  }
  if (finishedAt < install.firstSeenAt) install.firstSeenAt = finishedAt;
  install.level = Math.max(install.level, body.level);
  install.quests = knownQuests([...install.quests, ...body.quests]);
  install.badges = knownBadges([...install.badges, ...body.badges]);
  await install.save({ session });
  return stars;
}

module.exports = { addLessonResult, checkResult, MAX_RESULT_AGE_MS };
