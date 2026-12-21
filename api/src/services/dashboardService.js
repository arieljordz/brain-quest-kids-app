'use strict';
/**
 * Numbers for the owner's dashboard (Phase 6.0b, SRS §7.5). Everything is a count or an average
 * over many installs; nothing here is about one player. Installs deleted by the 12-month clean-up
 * still count through the kept totals (models/Total.js).
 */
const Install = require('../models/Install');
const LessonResult = require('../models/LessonResult');
const Total = require('../models/Total');
const { crystalCounts } = require('./statsService');
const { listAchievements, listWorlds } = require('../config/content');
const contentService = require('./contentService');

const DAY_MS = 24 * 60 * 60 * 1000;
const CHART_DAYS = 30;
const HARDEST = 10;
const MIN_ANSWERS = 5;

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const ratio = (a, b) => (b ? a / b : null);

/** Lessons finished per day for the last 30 days, by the phone's own date. */
async function lessonsPerDay(now) {
  const since = new Date(now - (CHART_DAYS + 1) * DAY_MS);
  const rows = await LessonResult.aggregate([
    { $match: { finishedAt: { $gte: since } } },
    { $group: { _id: '$localDate', lessons: { $sum: 1 } } },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r.lessons]));
  // A phone ahead of the server's clock can already be on tomorrow.
  const last = [isoDay(now), ...byDay.keys()]
    .filter((d) => d <= isoDay(now + DAY_MS))
    .sort()
    .at(-1);
  const lastMs = Date.parse(`${last}T00:00:00Z`);
  return Array.from({ length: CHART_DAYS }, (_, i) => {
    const day = isoDay(lastMs - (CHART_DAYS - 1 - i) * DAY_MS);
    return { day, lessons: byDay.get(day) ?? 0 };
  });
}

/** Per lesson, from the results kept: first-try accuracy and average minutes. */
async function resultsPerLesson() {
  const rows = await LessonResult.aggregate([
    {
      $project: {
        lessonId: 1,
        firstTryCorrect: 1,
        durationMs: 1,
        answered: {
          $size: { $filter: { input: '$activities', cond: { $ne: ['$$this.skipped', true] } } },
        },
      },
    },
    {
      $group: {
        _id: '$lessonId',
        results: { $sum: 1 },
        firstTry: { $sum: '$firstTryCorrect' },
        answered: { $sum: '$answered' },
        durationMs: { $sum: '$durationMs' },
      },
    },
  ]);
  return new Map(rows.map((r) => [r._id, r]));
}

/** The activities answered right first time least often (at least MIN_ANSWERS answers). */
async function hardestActivities() {
  const rows = await LessonResult.aggregate([
    { $unwind: '$activities' },
    { $match: { 'activities.skipped': { $ne: true } } },
    {
      $group: {
        _id: '$activities.activityId',
        answered: { $sum: 1 },
        firstTry: {
          $sum: {
            $cond: [{ $and: ['$activities.correct', { $eq: ['$activities.tries', 1] }] }, 1, 0],
          },
        },
        revealed: { $sum: { $cond: ['$activities.revealed', 1, 0] } },
      },
    },
    { $match: { answered: { $gte: MIN_ANSWERS } } },
    { $addFields: { accuracy: { $divide: ['$firstTry', '$answered'] } } },
    { $sort: { accuracy: 1, answered: -1, _id: 1 } },
    { $limit: HARDEST },
  ]);
  return rows.map((r) => {
    const lessonId = r._id.split('.').slice(0, 2).join('.');
    return {
      activityId: r._id,
      lessonTitle: contentService.lessonTitle(lessonId) ?? lessonId,
      prompt: contentService.activityPrompt(r._id),
      answered: r.answered,
      accuracy: r.accuracy,
      revealedShare: r.revealed / r.answered,
    };
  });
}

/** Installs per quest or badge ID: kept installs plus the kept totals. */
async function holders(field, prefix) {
  const [rows, kept] = await Promise.all([
    Install.aggregate([{ $unwind: `$${field}` }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }]),
    Total.find({ key: new RegExp(`^${prefix}:`) }).lean(),
  ]);
  const counts = new Map(rows.map((r) => [r._id, r.n]));
  for (const t of kept) {
    const id = t.key.slice(prefix.length + 1);
    counts.set(id, (counts.get(id) ?? 0) + t.installs);
  }
  return counts;
}

/** Everything the dashboard shows. */
async function getDashboard(now = Date.now()) {
  await contentService.ensureFresh();
  const since = (days) => ({ lastPlayedAt: { $gte: new Date(now - days * DAY_MS) } });
  const [
    liveInstalls,
    active7,
    active30,
    keptAll,
    crystals,
    perDay,
    perLesson,
    hardest,
    quests,
    badges,
    versions,
  ] = await Promise.all([
    Install.countDocuments(),
    Install.countDocuments(since(7)),
    Install.countDocuments(since(30)),
    Total.findOne({ key: 'all' }).lean(),
    crystalCounts(),
    lessonsPerDay(now),
    resultsPerLesson(),
    hardestActivities(),
    holders('quests', 'quest'),
    holders('badges', 'badge'),
    Install.aggregate([
      {
        $group: {
          _id: '$appVersion',
          installs: { $sum: 1 },
          active30: {
            $sum: { $cond: [{ $gte: ['$lastPlayedAt', new Date(now - 30 * DAY_MS)] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: -1 } },
    ]),
  ]);

  const worlds = listWorlds().map((w) => {
    const lessons = w.lessonIds.map((id) => {
      const c = crystals.lessons.get(id) ?? { installs: 0, completions: 0, stars: 0 };
      const r = perLesson.get(id);
      return {
        id,
        title: contentService.lessonTitle(id) ?? id,
        players: c.installs,
        finishes: c.completions,
        averageStars: ratio(c.stars, c.installs),
        accuracy: r ? ratio(r.firstTry, r.answered) : null,
        averageMinutes: r ? r.durationMs / r.results / 60000 : null,
      };
    });
    return {
      id: w.id,
      name: w.name,
      players: crystals.worlds.get(w.id)?.installs ?? 0,
      crystalsLit: lessons.reduce((sum, l) => sum + l.players, 0),
      lessons,
      quests: w.quests.map((q) => ({ id: q.id, title: q.title, installs: quests.get(q.id) ?? 0 })),
    };
  });

  const lessonTotals = [...crystals.lessons.values()];
  return {
    generatedAt: new Date(now).toISOString(),
    totals: {
      installs: liveInstalls + (keptAll?.installs ?? 0),
      removedInstalls: keptAll?.installs ?? 0,
      active7,
      active30,
      lessonsFinished: lessonTotals.reduce((sum, c) => sum + c.completions, 0),
      crystalsLit: lessonTotals.reduce((sum, c) => sum + c.installs, 0),
    },
    perDay,
    worlds,
    hardest,
    badges: listAchievements().map((b) => ({
      id: b.id,
      name: b.name,
      installs: badges.get(b.id) ?? 0,
    })),
    versions: versions.map((v) => ({ version: v._id, installs: v.installs, active30: v.active30 })),
    // The questions phones get (Phase 6.7a).
    content: contentService.summary(),
  };
}

module.exports = { getDashboard, CHART_DAYS };
