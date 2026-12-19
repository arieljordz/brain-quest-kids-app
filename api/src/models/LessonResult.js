'use strict';
const mongoose = require('mongoose');

/**
 * One finished lesson run from one install (SRS §5). `clientResultId` is made by the app for the
 * run, so a result sent twice is stored once.
 */
const activitySchema = new mongoose.Schema(
  {
    activityId: { type: String, required: true },
    correct: { type: Boolean, default: false },
    tries: { type: Number, default: 0 },
    hintUsed: { type: Boolean, default: false },
    revealed: { type: Boolean, default: false },
    skipped: { type: Boolean, default: false },
    timeMs: { type: Number, default: 0 },
  },
  { _id: false },
);

const lessonResultSchema = new mongoose.Schema(
  {
    installId: { type: String, required: true },
    clientResultId: { type: String, required: true },
    lessonId: { type: String, required: true },
    worldId: { type: String, required: true },
    contentVersion: { type: String, required: true },
    appVersion: { type: String, required: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, required: true },
    // The phone's own date when the lesson ended, for "lessons per day".
    localDate: { type: String, required: true },
    durationMs: { type: Number, required: true, min: 0 },
    activities: { type: [activitySchema], default: [] },
    firstTryCorrect: { type: Number, required: true, min: 0 },
    stars: { type: Number, required: true, min: 1, max: 3 },
  },
  { timestamps: true },
);

lessonResultSchema.index({ installId: 1, clientResultId: 1 }, { unique: true });
lessonResultSchema.index({ lessonId: 1, finishedAt: -1 });
lessonResultSchema.index({ finishedAt: -1 });

module.exports = mongoose.models.LessonResult || mongoose.model('LessonResult', lessonResultSchema);
