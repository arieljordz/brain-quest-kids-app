'use strict';
const mongoose = require('mongoose');

/**
 * A child's profile (SRS §5.3). Entered by the parent; holds no personal data beyond a display
 * name, an avatar and a grade.
 */
const childProfileSchema = new mongoose.Schema(
  {
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Parent', required: true, index: true },
    displayName: { type: String, required: true, trim: true, minlength: 1, maxlength: 20 },
    avatarId: { type: String, required: true },
    grade: { type: Number, required: true, min: 1, max: 6 },
  },
  { timestamps: true },
);

childProfileSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    displayName: this.displayName,
    avatarId: this.avatarId,
    grade: this.grade,
    createdAt: this.createdAt.toISOString(),
  };
};

module.exports = mongoose.models.ChildProfile || mongoose.model('ChildProfile', childProfileSchema);
