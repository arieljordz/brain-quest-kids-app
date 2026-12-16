'use strict';
const mongoose = require('mongoose');

/** One per child (SRS §5.9). Filled by the shop and quests from Phase 4.2. */
const inventorySchema = new mongoose.Schema(
  {
    childId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    owned: {
      type: [
        {
          _id: false,
          itemId: { type: String, required: true },
          acquiredAt: { type: Date, required: true },
          source: { type: String, enum: ['shop', 'quest'], required: true },
        },
      ],
      default: [],
    },
    equipped: {
      hat: { type: String, default: null },
      outfit: { type: String, default: null },
      accessory: { type: String, default: null },
      pet: { type: String, default: null },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.models.Inventory || mongoose.model('Inventory', inventorySchema);
