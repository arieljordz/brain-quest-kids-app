'use strict';
const mongoose = require('mongoose');

/**
 * A lesson changed in the question editor and not yet published (Phase 6.7b). Phones never see
 * drafts: publishing turns every draft into one release (models/ContentRelease) and deletes them.
 * `base` is the release the lesson was taken from, to warn when it changed since.
 */
const contentDraftSchema = new mongoose.Schema(
  {
    lessonId: { type: String, required: true, unique: true, maxlength: 40 },
    worldId: { type: String, required: true, maxlength: 30 },
    base: { type: Number, required: true, min: 0 },
    lesson: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: { createdAt: false, updatedAt: true }, minimize: false },
);

module.exports = mongoose.model('ContentDraft', contentDraftSchema);
