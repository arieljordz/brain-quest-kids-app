'use strict';

/**
 * Shop and wardrobe rules (GDD §9, SRS §7.3), used by the app to show what a child can buy and by
 * the API, which has the final say. Items come from content/global/items.json.
 */

/** The four places an item can be worn, in the order screens show them. */
const SLOTS = ['hat', 'outfit', 'accessory', 'pet'];

/** Nothing worn. */
const NOTHING_EQUIPPED = Object.freeze({ hat: null, outfit: null, accessory: null, pet: null });

/**
 * Why a child can't buy `item` right now, or null if they can:
 *   'not-for-sale' (unknown, or a quest reward), 'owned', 'level' (level too low), 'coins'.
 */
function purchaseBlock(item, { coins = 0, level = 1, owned = [] } = {}) {
  if (!item || item.source !== 'shop' || !Number.isInteger(item.price)) return 'not-for-sale';
  if (owned.includes(item.id)) return 'owned';
  if (level < (item.levelRequired ?? 1)) return 'level';
  if (coins < item.price) return 'coins';
  return null;
}

/**
 * Checks a set of worn items against what the child owns. Returns the first slot that is wrong
 * (an item that isn't owned, doesn't exist, or belongs in another slot), or null if all are fine.
 * `itemOf(id)` finds an item by ID.
 */
function wrongSlot(equipped, owned, itemOf) {
  for (const slot of SLOTS) {
    const id = equipped?.[slot] ?? null;
    if (id === null) continue;
    const item = itemOf(id);
    if (!item || item.slot !== slot || !owned.includes(id)) return slot;
  }
  return null;
}

/** A full equipped set: every slot present, missing ones empty. */
function fullEquipped(equipped) {
  return Object.fromEntries(SLOTS.map((slot) => [slot, equipped?.[slot] ?? null]));
}

/** Wears `itemId` in its slot, or takes it off if it is already worn there. */
function toggleItem(equipped, item) {
  const next = fullEquipped(equipped);
  next[item.slot] = next[item.slot] === item.id ? null : item.id;
  return next;
}

module.exports = { SLOTS, NOTHING_EQUIPPED, purchaseBlock, wrongSlot, fullEquipped, toggleItem };
