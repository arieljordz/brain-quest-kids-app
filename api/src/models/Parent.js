'use strict';
const mongoose = require('mongoose');

/**
 * A parent account (SRS §5.1). Children have no login of their own.
 */
const parentSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 50 },
    isAdultConfirmed: { type: Boolean, required: true },
    consent: {
      version: { type: String, required: true },
      acceptedAt: { type: Date, required: true },
    },
    emailVerifiedAt: { type: Date, default: null }, // Phase 5.2
    deletedAt: { type: Date, default: null }, // Phase 5.2
  },
  { timestamps: true },
);

/** The only parent fields the API ever sends back. */
parentSchema.methods.toPublic = function toPublic() {
  return { id: this._id.toString(), name: this.name, email: this.email };
};

module.exports = mongoose.models.Parent || mongoose.model('Parent', parentSchema);
