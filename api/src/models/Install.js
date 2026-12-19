'use strict';
const mongoose = require('mongoose');

/**
 * One copy of the game on one phone, known only by a random install ID the app makes (SRS §5).
 * Nothing here says who plays: no name, avatar, email or device details. Each lesson ("crystal")
 * appears once per install however often it is replayed, so group numbers count players, not
 * replays.
 */
const lessonSchema = new mongoose.Schema(
  {
    lessonId: { type: String, required: true },
    bestStars: { type: Number, required: true, min: 1, max: 3 },
    completions: { type: Number, required: true, min: 1 },
    firstCompletedAt: { type: Date, required: true },
  },
  { _id: false },
);

const installSchema = new mongoose.Schema(
  {
    installId: { type: String, required: true, unique: true },
    firstSeenAt: { type: Date, required: true },
    lastPlayedAt: { type: Date, required: true },
    appVersion: { type: String, required: true },
    level: { type: Number, required: true, min: 1 },
    // Each lesson finished on this install, once, with its best result.
    lessons: { type: [lessonSchema], default: [] },
    quests: { type: [String], default: [] },
    badges: { type: [String], default: [] },
  },
  { timestamps: true },
);

installSchema.index({ lastPlayedAt: 1 });
installSchema.index({ 'lessons.lessonId': 1 });

module.exports = mongoose.models.Install || mongoose.model('Install', installSchema);
