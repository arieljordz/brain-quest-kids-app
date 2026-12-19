'use strict';
const mongoose = require('mongoose');

/**
 * Totals kept from installs deleted after 12 months without play (SRS §5), so group numbers and
 * the owner's totals never drop. One document per key:
 *   all                  installs, completions (lessons finished), stars (best stars)
 *   world:<worldId>      installs that explored the world
 *   lesson:<lessonId>    installs that lit the crystal, completions, stars (sum of best stars)
 *   quest:<questId>      installs that finished the quest
 *   badge:<badgeId>      installs that won the badge
 * Nothing here belongs to one install.
 */
const totalSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    installs: { type: Number, default: 0 },
    completions: { type: Number, default: 0 },
    stars: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.models.Total || mongoose.model('Total', totalSchema);
