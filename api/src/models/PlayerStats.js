'use strict';
const mongoose = require('mongoose');

/** One per child (SRS §5.4). Rewards update it from Phase 2.4. */
const playerStatsSchema = new mongoose.Schema(
  {
    childId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    coins: { type: Number, default: 0, min: 0 },
    totalStars: { type: Number, default: 0, min: 0 },
    daysPlayed: { type: [String], default: [] },
    // Answers right on the third try, for Never Give Up (4.3). No default: a child from before 4.3
    // has none stored, and their count is worked out once from their attempts.
    retrySuccesses: { type: Number, min: 0 },
    lastPlayedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

playerStatsSchema.methods.toSummary = function toSummary() {
  return { level: this.level, xp: this.xp, coins: this.coins, totalStars: this.totalStars };
};

module.exports = mongoose.models.PlayerStats || mongoose.model('PlayerStats', playerStatsSchema);
