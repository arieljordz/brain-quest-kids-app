'use strict';
const mongoose = require('mongoose');

/**
 * One per child per quest (SRS §5.7). The quest's reward is given exactly once: in the same
 * transaction that first sets `completedAt`.
 */
const questProgressSchema = new mongoose.Schema(
  {
    childId: { type: mongoose.Schema.Types.ObjectId, required: true },
    questId: { type: String, required: true },
    worldId: { type: String, required: true },
    progress: { type: Number, default: 0, min: 0 },
    target: { type: Number, default: 0, min: 0 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

questProgressSchema.index({ childId: 1, questId: 1 }, { unique: true });

module.exports =
  mongoose.models.QuestProgress || mongoose.model('QuestProgress', questProgressSchema);
