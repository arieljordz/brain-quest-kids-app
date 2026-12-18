'use strict';
const mongoose = require('mongoose');

/** One per child per lesson (SRS §5.6). Unlocks aren't stored: they follow from bestStars. */
const learningProgressSchema = new mongoose.Schema(
  {
    childId: { type: mongoose.Schema.Types.ObjectId, required: true },
    lessonId: { type: String, required: true },
    worldId: { type: String, required: true },
    bestStars: { type: Number, default: 0, min: 0, max: 3 },
    completions: { type: Number, default: 0, min: 0 },
    bestFirstTryAccuracy: { type: Number, default: 0, min: 0, max: 1 },
    firstCompletedAt: { type: Date, default: null },
    lastPlayedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

learningProgressSchema.index({ childId: 1, lessonId: 1 }, { unique: true });
learningProgressSchema.index({ childId: 1, worldId: 1 });

module.exports =
  mongoose.models.LearningProgress || mongoose.model('LearningProgress', learningProgressSchema);
