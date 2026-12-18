'use strict';
/**
 * Buying items with coins and choosing what to wear (GDD §9, SRS §7.3). The server has the final
 * say: the app checks the same shared rules first only so it can show why an item can't be
 * bought yet.
 */
const mongoose = require('mongoose');
const { levelForXp } = require('../../../shared/levels');
const { fullEquipped, purchaseBlock, wrongSlot } = require('../../../shared/items');
const PlayerStats = require('../models/PlayerStats');
const Inventory = require('../models/Inventory');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { getItem } = require('../config/content');
const { unlockAchievements } = require('./achievementService');
const { findOwnChild } = require('./childService');
const { progressOf } = require('./progressService');

function purchaseError(block, item) {
  switch (block) {
    case 'owned':
      return ApiError.conflict('This item is already yours.');
    case 'level':
      return new ApiError(403, 'FORBIDDEN', `Reach level ${item.levelRequired} to buy this item.`, [
        { field: 'itemId', issue: 'level too low' },
      ]);
    case 'coins':
      return ApiError.conflict('Not enough coins yet.', 'INSUFFICIENT_COINS');
    default:
      return ApiError.badRequest('This item is not for sale.', [
        { field: 'itemId', issue: 'not for sale' },
      ]);
  }
}

/** POST /children/:id/purchases: takes the coins and adds the item, in one transaction. */
async function buyItem(parentId, childId, itemId, now = new Date()) {
  const child = await findOwnChild(parentId, childId);
  const item = getItem(itemId);
  const session = await mongoose.startSession();
  let achievementsUnlocked = [];
  try {
    await session.withTransaction(async () => {
      // One at a time: a transaction can't run two reads at once.
      const stats = await PlayerStats.findOne({ childId: child._id }).session(session);
      const inventory = await Inventory.findOne({ childId: child._id }).session(session);
      const block = purchaseBlock(item, {
        coins: stats?.coins ?? 0,
        level: levelForXp(stats?.xp ?? 0),
        owned: (inventory?.owned ?? []).map((o) => o.itemId),
      });
      if (block) throw purchaseError(block, item);

      // Both updates re-check their condition, so a second buy at the same moment can't slip
      // through: it either fails here or is retried by the transaction and sees the first.
      const paid = await PlayerStats.updateOne(
        { childId: child._id, coins: { $gte: item.price } },
        { $inc: { coins: -item.price } },
        { session },
      );
      if (paid.modifiedCount !== 1) throw purchaseError('coins', item);
      const added = await Inventory.updateOne(
        { childId: child._id, 'owned.itemId': { $ne: item.id } },
        { $push: { owned: { itemId: item.id, acquiredAt: now, source: 'shop' } } },
        { session, upsert: !inventory },
      );
      if (added.modifiedCount + added.upsertedCount !== 1) throw purchaseError('owned', item);

      // First Treasure, and anything else now met (a retried transaction starts again from []).
      achievementsUnlocked = await unlockAchievements(child._id, session, now);
    });
  } finally {
    await session.endSession();
  }
  logger.info('shop.purchase', { childId: String(child._id), itemId: item.id });
  return { progress: await progressOf(child._id), achievementsUnlocked };
}

/** PUT /children/:id/equipped: what the child wears; each item must be owned and in its slot. */
async function setEquipped(parentId, childId, body) {
  const child = await findOwnChild(parentId, childId);
  const equipped = fullEquipped(body);
  const inventory = await Inventory.findOne({ childId: child._id });
  const owned = (inventory?.owned ?? []).map((o) => o.itemId);
  const slot = wrongSlot(equipped, owned, getItem);
  if (slot) {
    throw ApiError.badRequest('You can only wear your own items, each in its place.', [
      { field: slot, issue: 'not an owned item for this slot' },
    ]);
  }
  await Inventory.updateOne({ childId: child._id }, { $set: { equipped } }, { upsert: true });
  return { progress: await progressOf(child._id) };
}

module.exports = { buyItem, setEquipped };
