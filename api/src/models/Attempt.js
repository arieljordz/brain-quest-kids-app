'use strict';
const mongoose = require('mongoose');

/**
 * One finished lesson run (SRS §5.5). `clientResultId` is made by the app and is the idempotency
 * key: a result sent twice is stored once, and the second call gets the first call's outcome.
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

const attemptSchema = new mongoose.Schema(
  {
    childId: { type: mongoose.Schema.Types.ObjectId, required: true },
    clientResultId: { type: String, required: true },
    lessonId: { type: String, required: true },
    worldId: { type: String, required: true },
    contentVersion: { type: String, required: true },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date, required: true },
    durationMs: { type: Number, required: true, min: 0 },
    activities: { type: [activitySchema], default: [] },
    firstTryCorrect: { type: Number, required: true, min: 0 },
    stars: { type: Number, required: true, min: 1, max: 3 },
    rewards: {
      xp: { type: Number, required: true, min: 0 },
      coins: { type: Number, required: true, min: 0 },
    },
    // What POST /lesson-results answered (result, levelUp, questsCompleted, achievementsUnlocked),
    // sent again unchanged if the same result arrives twice.
    outcome: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

attemptSchema.index({ childId: 1, clientResultId: 1 }, { unique: true });
attemptSchema.index({ childId: 1, finishedAt: -1 });

module.exports = mongoose.models.Attempt || mongoose.model('Attempt', attemptSchema);
