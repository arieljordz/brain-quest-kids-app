'use strict';
/**
 * The parent report for one child (SRS §7.3 GET /children/:id/report), built from their attempts
 * and progress. Dates are in the parent's time zone (`tz`, an IANA name like "Asia/Manila"), so
 * "this week" means today and the 6 days before where the parent is.
 */
const {
  accuracyOf,
  skillCounts,
  skillHighlights,
  inLastWeek,
  daysBefore,
} = require('../../../shared/report');
const { levelForXp } = require('../../../shared/levels');
const Attempt = require('../models/Attempt');
const LearningProgress = require('../models/LearningProgress');
const PlayerStats = require('../models/PlayerStats');
const { listWorlds, skillName, skillTagsOf } = require('../config/content');
const { findOwnChild } = require('./childService');

/** How many recent lessons the report lists. */
const RECENT = 10;
const MAX_STARS = 3;

/** True if `tz` is a time zone this server knows. */
function isTimeZone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** "YYYY-MM-DD" of `date` in time zone `tz`. */
function localDateIn(date, tz) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

async function getReport(parentId, childId, { tz = 'UTC' } = {}, now = new Date()) {
  const child = await findOwnChild(parentId, childId);
  const [stats, lessons, attempts] = await Promise.all([
    PlayerStats.findOne({ childId: child._id }),
    LearningProgress.find({ childId: child._id }),
    Attempt.find({ childId: child._id })
      .sort({ finishedAt: -1 })
      .select('lessonId worldId finishedAt durationMs stars activities'),
  ]);

  // This week: attempts finished today or in the 6 days before, in the parent's time zone.
  const today = localDateIn(now, tz);
  const weekStart = daysBefore(today, 6);
  const thisWeek = attempts.filter((a) => inLastWeek(localDateIn(a.finishedAt, tz), today));
  const weekMs = thisWeek.reduce((sum, a) => sum + (a.durationMs ?? 0), 0);

  const allActivities = attempts.flatMap((a) => a.activities);
  const accuracy = accuracyOf(allActivities);
  const bestByLesson = new Map(lessons.map((l) => [l.lessonId, l.bestStars]));

  const worlds = listWorlds().map((world) => {
    const done = world.lessonIds.filter((id) => bestByLesson.get(id) > 0);
    const worldActivities = attempts
      .filter((a) => a.worldId === world.id)
      .flatMap((a) => a.activities);
    return {
      worldId: world.id,
      lessonsCompleted: done.length,
      lessonsTotal: world.lessonIds.length,
      stars: done.reduce((sum, id) => sum + bestByLesson.get(id), 0),
      starsTotal: world.lessonIds.length * MAX_STARS,
      firstTryAccuracy: accuracyOf(worldActivities).accuracy,
    };
  });

  const named = (list) => list.map((s) => ({ ...s, name: skillName(s.tag) }));
  const highlights = skillHighlights(skillCounts(allActivities, skillTagsOf));

  return {
    summary: {
      level: levelForXp(stats?.xp ?? 0),
      lessonsCompleted: lessons.filter((l) => l.bestStars > 0).length,
      totalStars: stats?.totalStars ?? 0,
      minutesThisWeek: Math.round(weekMs / 60000),
      lessonsThisWeek: thisWeek.length,
      firstTryAccuracy: accuracy.accuracy,
      answered: accuracy.answered,
    },
    week: { from: weekStart, to: today, timeZone: tz },
    worlds,
    skills: {
      strongest: named(highlights.strongest),
      needsPractice: named(highlights.needsPractice),
    },
    recent: attempts.slice(0, RECENT).map((a) => ({
      lessonId: a.lessonId,
      stars: a.stars,
      finishedAt: a.finishedAt,
      minutes: Math.max(1, Math.round((a.durationMs ?? 0) / 60000)),
      firstTryAccuracy: accuracyOf(a.activities).accuracy,
    })),
  };
}

module.exports = { getReport, isTimeZone, localDateIn };
