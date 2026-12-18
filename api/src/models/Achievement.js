'use strict';
const mongoose = require('mongoose');

/**
 * One per child per unlocked badge (SRS §5.8). Only unlocked badges are stored; the badge's reward
 * is given in the same transaction that creates this, so it's given exactly once.
 */
const achievementSchema = new mongoose.Schema(
  {
    childId: { type: mongoose.Schema.Types.ObjectId, required: true },
    achievementId: { type: String, required: true },
    unlockedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

achievementSchema.index({ childId: 1, achievementId: 1 }, { unique: true });

module.exports = mongoose.models.Achievement || mongoose.model('Achievement', achievementSchema);
