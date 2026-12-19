'use strict';
/**
 * The 12-month clean-up (SRS §5): an install not played for 12 months is deleted with its lesson
 * results. Its counts are first added to the kept totals (models/Total.js), in the same
 * transaction, so group numbers and the owner's totals never drop.
 */
const mongoose = require('mongoose');
const Install = require('../models/Install');
const LessonResult = require('../models/LessonResult');
const Total = require('../models/Total');
const logger = require('../utils/logger');
const { clearGroupNumbers } = require('./statsService');

const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_MS = 365 * DAY_MS;
const BATCH = 100;

/** The `$inc` per totals key for a batch of installs. */
function totalsFor(installs) {
  const inc = new Map();
  const bump = (key, by) => {
    const now = inc.get(key) ?? { installs: 0, completions: 0, stars: 0 };
    for (const [field, n] of Object.entries(by)) now[field] += n;
    inc.set(key, now);
  };
  for (const install of installs) {
    let completions = 0;
    let stars = 0;
    const worlds = new Set();
    for (const l of install.lessons) {
      bump(`lesson:${l.lessonId}`, { installs: 1, completions: l.completions, stars: l.bestStars });
      completions += l.completions;
      stars += l.bestStars;
      worlds.add(l.lessonId.split('.')[0]);
    }
    for (const w of worlds) bump(`world:${w}`, { installs: 1 });
    for (const q of install.quests) bump(`quest:${q}`, { installs: 1 });
    for (const b of install.badges) bump(`badge:${b}`, { installs: 1 });
    bump('all', { installs: 1, completions, stars });
  }
  return inc;
}

/** Deletes installs last played before 12 months ago. Returns how many were removed. */
async function removeOldInstalls(now = Date.now()) {
  const cutoff = new Date(now - KEEP_MS);
  let removed = 0;
  for (;;) {
    const session = await mongoose.startSession();
    let count = 0;
    try {
      await session.withTransaction(async () => {
        const installs = await Install.find({ lastPlayedAt: { $lt: cutoff } })
          .limit(BATCH)
          .session(session)
          .lean();
        count = installs.length;
        if (!count) return;
        const ops = [...totalsFor(installs)].map(([key, $inc]) => ({
          updateOne: { filter: { key }, update: { $inc }, upsert: true },
        }));
        await Total.bulkWrite(ops, { session });
        const ids = installs.map((i) => i.installId);
        await LessonResult.deleteMany({ installId: { $in: ids } }, { session });
        await Install.deleteMany({ _id: { $in: installs.map((i) => i._id) } }, { session });
      });
    } finally {
      await session.endSession();
    }
    removed += count;
    if (count < BATCH) break;
  }
  if (removed) clearGroupNumbers();
  logger.info('cleanup.done', { removed });
  return removed;
}

/** Runs the clean-up now and then once a day while the server runs. Returns a stop function. */
function startCleanupSchedule() {
  const run = () =>
    removeOldInstalls().catch((err) => logger.error('cleanup.failed', { error: err.message }));
  run();
  const timer = setInterval(run, DAY_MS);
  timer.unref();
  return () => clearInterval(timer);
}

module.exports = { removeOldInstalls, startCleanupSchedule, totalsFor, KEEP_MS };
