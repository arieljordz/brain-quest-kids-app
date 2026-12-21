'use strict';
const mongoose = require('mongoose');

/**
 * A world, quest list, badge list or skill list changed in the editor and not yet published
 * (Phase 6.7d), next to the lesson drafts (models/ContentDraft). Phones never see drafts:
 * publishing turns every draft into one release and deletes them. `key` is the document's key
 * (`world:numeria`, `quests:numeria`, `achievements`, `skills`); `base` is the release it was
 * taken from, to warn when it changed since.
 */
const documentDraftSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, maxlength: 60 },
    base: { type: Number, required: true, min: 0 },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: { createdAt: false, updatedAt: true }, minimize: false },
);

module.exports = mongoose.model('DocumentDraft', documentDraftSchema);
