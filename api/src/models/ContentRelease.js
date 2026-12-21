'use strict';
const mongoose = require('mongoose');

/**
 * One published release of questions (Phase 6.7a, SRS §5.4). Release 1 holds every lesson; each
 * later one holds only the lessons it changed, so the history is never rewritten and a roll back is
 * a new release. The lessons are stored exactly as in content/ (the content schema), one entry per
 * lesson. Nothing here is about players.
 */
const entrySchema = new mongoose.Schema(
  {
    lessonId: { type: String, required: true },
    worldId: { type: String, required: true },
    // The question format (shared/content.js): phones get only lessons in a format they know.
    format: { type: Number, required: true, min: 1 },
    lesson: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false },
);

const contentReleaseSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true, unique: true, min: 1 },
    // import: the first load · publish: changed lessons · rollback: back to an earlier release
    source: { type: String, enum: ['import', 'publish', 'rollback'], required: true },
    note: { type: String, default: '', maxlength: 200 },
    lessons: { type: [entrySchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
);

module.exports =
  mongoose.models.ContentRelease || mongoose.model('ContentRelease', contentReleaseSchema);
