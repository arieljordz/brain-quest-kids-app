'use strict';
/**
 * Group numbers (SRS §7.4): how many installs explore each world and have lit each crystal,
 * counting both the installs kept and the totals of deleted ones. A count under GROUP_MINIMUM is
 * never sent, so a small number can't point at one child. Players see only these numbers.
 */
const Install = require('../models/Install');
const Total = require('../models/Total');

const GROUP_MINIMUM = 10;
const CACHE_MS = 10 * 60 * 1000;

/** The world a lesson ID belongs to: `numeria.l04` → `numeria`. */
const worldOfLesson = { $arrayElemAt: [{ $split: ['$lessons.lessonId', '.'] }, 0] };

/**
 * Per lesson and per world: installs (live + kept totals), completions and the sum of best stars
 * (lessons only). Used by the group numbers and the owner's dashboard.
 * Returns `{ lessons: Map<id, {installs, completions, stars}>, worlds: Map<id, {installs}> }`.
 */
async function crystalCounts() {
  const [lessonRows, worldRows, kept] = await Promise.all([
    Install.aggregate([
      { $unwind: '$lessons' },
      {
        $group: {
          _id: '$lessons.lessonId',
          installs: { $sum: 1 },
          completions: { $sum: '$lessons.completions' },
          stars: { $sum: '$lessons.bestStars' },
        },
      },
    ]),
    Install.aggregate([
      { $unwind: '$lessons' },
      { $group: { _id: { install: '$_id', world: worldOfLesson } } },
      { $group: { _id: '$_id.world', installs: { $sum: 1 } } },
    ]),
    Total.find({ key: /^(lesson|world):/ }).lean(),
  ]);

  const lessons = new Map();
  const worlds = new Map();
  const add = (map, id, row) => {
    const now = map.get(id) ?? { installs: 0, completions: 0, stars: 0 };
    map.set(id, {
      installs: now.installs + (row.installs ?? 0),
      completions: now.completions + (row.completions ?? 0),
      stars: now.stars + (row.stars ?? 0),
    });
  };
  for (const r of lessonRows) add(lessons, r._id, r);
  for (const r of worldRows) add(worlds, r._id, r);
  for (const t of kept) {
    const [kind, ...rest] = t.key.split(':');
    add(kind === 'lesson' ? lessons : worlds, rest.join(':'), t);
  }
  return { lessons, worlds };
}

/** Installs per id, only where there are at least GROUP_MINIMUM. */
const shown = (map) =>
  Object.fromEntries(
    [...map]
      .filter(([, v]) => v.installs >= GROUP_MINIMUM)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, v]) => [id, v.installs]),
  );

let cache; // { at, value }

/** The numbers the game shows, worked out at most every 10 minutes. */
async function getGroupNumbers(now = Date.now()) {
  if (cache && now - cache.at < CACHE_MS) return cache.value;
  const { lessons, worlds } = await crystalCounts();
  const value = {
    minimum: GROUP_MINIMUM,
    worlds: shown(worlds),
    lessons: shown(lessons),
    updatedAt: new Date(now).toISOString(),
  };
  cache = { at: now, value };
  return value;
}

/** Forgets the cached numbers (tests, and after the clean-up). */
const clearGroupNumbers = () => {
  cache = undefined;
};

module.exports = { GROUP_MINIMUM, crystalCounts, getGroupNumbers, clearGroupNumbers };
