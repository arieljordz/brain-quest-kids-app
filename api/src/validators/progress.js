'use strict';
const { z } = require('zod');
const { isTimeZone } = require('../services/reportService');

/** A lesson has at most 12 activities (content schema); a little headroom for older packs. */
const MAX_ACTIVITIES = 20;
// An activity's time is capped at 5 minutes when added up (SRS §5.5), but any value is kept as sent
// up to an hour.
const MAX_ACTIVITY_MS = 60 * 60 * 1000;

const id = (max) =>
  z
    .string()
    .min(1)
    .max(max)
    .regex(/^[a-z0-9][a-z0-9.-]*$/, 'must be a content ID like numeria.l01');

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

/** POST /children/:id/lesson-results (SRS §7.3). */
const lessonResultBody = z
  .object({
    // Made by the app for each finished run; the idempotency key.
    clientResultId: z
      .string()
      .min(8)
      .max(64)
      .regex(/^[A-Za-z0-9-]+$/, 'must be letters, digits and dashes'),
    lessonId: id(64),
    contentVersion: z
      .string()
      .max(20)
      .regex(/^\d+\.\d+\.\d+$/, 'must be a version like 1.0.0'),
    startedAt: z.iso.datetime({ offset: true }),
    finishedAt: z.iso.datetime({ offset: true }),
    // The child's local date when they finished, for "days played".
    localDate: z.iso.date(),
    activities: z.array(activityResult).min(1).max(MAX_ACTIVITIES),
  })
  .strict();

/** GET /children/:id/report?tz=Asia/Manila (the parent's time zone; UTC if left out). */
const reportQuery = z
  .object({
    tz: z.string().max(64).refine(isTimeZone, 'Use a time zone name like Asia/Manila.').optional(),
  })
  .strict();

module.exports = {
  reportQuery,
  lessonResultBody,
};
