'use strict';
const { z } = require('zod');

/** A lesson has at most 12 activities (content schema); a little headroom for older packs. */
const MAX_ACTIVITIES = 20;
// An activity's time is capped at 5 minutes when added up, but any value is kept as sent up to an
// hour.
const MAX_ACTIVITY_MS = 60 * 60 * 1000;
/** Far above any level the game reaches; only stops nonsense. */
const MAX_LEVEL = 200;

const id = (max) =>
  z
    .string()
    .min(1)
    .max(max)
    .regex(/^[a-z0-9][a-z0-9.-]*$/, 'must be a content ID like numeria.l01');

const version = z
  .string()
  .max(20)
  .regex(/^\d+\.\d+\.\d+$/, 'must be a version like 1.0.0');

const activityResult = z
  .object({
    activityId: id(64),
    correct: z.boolean().optional(),
    tries: z.number().int().min(1).max(3).optional(),
    hintUsed: z.boolean().optional(),
    revealed: z.boolean().optional(),
    // The app couldn't show this activity: it counts neither way (shared/stars.js).
    skipped: z.boolean().optional(),
    timeMs: z.number().int().min(0).max(MAX_ACTIVITY_MS).default(0),
  })
  .strict();

/** The install ID in the path: a random version 4 UUID made by the app, nothing else. */
const installParams = z
  .object({
    installId: z
      .string()
      .regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        'must be a random install ID',
      ),
  })
  .strict();

/** POST /installs/:installId/lesson-results (SRS §7). Nothing in it says who plays. */
const lessonResultBody = z
  .object({
    // Made by the app for each finished run, so a result sent twice is stored once.
    clientResultId: z
      .string()
      .min(8)
      .max(64)
      .regex(/^[A-Za-z0-9-]+$/, 'must be letters, digits and dashes'),
    lessonId: id(64),
    contentVersion: version,
    appVersion: version,
    startedAt: z.iso.datetime({ offset: true }),
    finishedAt: z.iso.datetime({ offset: true }),
    // The phone's own date when the lesson ended.
    localDate: z.iso.date(),
    activities: z.array(activityResult).min(1).max(MAX_ACTIVITIES),
    // The player's level, quests done and badges won so far, as the phone has them.
    level: z.number().int().min(1).max(MAX_LEVEL),
    quests: z.array(id(64)).max(200).default([]),
    badges: z.array(id(64)).max(200).default([]),
  })
  .strict();

module.exports = { installParams, lessonResultBody };
