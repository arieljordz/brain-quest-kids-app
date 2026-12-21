'use strict';
const mongoose = require('mongoose');

/**
 * One published release of content (Phase 6.7a, SRS §5.4). Release 1 holds every lesson; each
 * later one holds only the lessons it changed, so the history is never rewritten and a roll back is
 * a new release. The lessons are stored exactly as in content/ (the content schema), one entry per
 * lesson. Since Phase 6.7c releases also hold worlds, quests, badges, skills and avatars as
 * documents, the same way. Nothing here is about players.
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

// A world, a world's quests, or the badge, skill or avatar list (Phase 6.7c, shared/content.js).
const documentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, maxlength: 60 },
    format: { type: Number, required: true, min: 1 },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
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
    documents: { type: [documentSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
);

module.exports =
  mongoose.models.ContentRelease || mongoose.model('ContentRelease', contentReleaseSchema);
