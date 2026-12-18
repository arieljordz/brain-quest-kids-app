/**
 * Shop and quest items (content/global/items.json, GDD §9). Shown as emoji until the drawn art
 * arrives in 4.5. The rules for buying and wearing them are in shared/items.js.
 */
import catalog from '../../content/global/items.json';
import {
  NOTHING_EQUIPPED,
  SLOTS,
  fullEquipped,
  purchaseBlock,
  toggleItem,
  wrongSlot,
} from '../../shared/items.js';

export { NOTHING_EQUIPPED, SLOTS, fullEquipped, purchaseBlock, toggleItem, wrongSlot };

const BY_ID = new Map(catalog.map((i) => [i.id, i]));

export const getItem = (id) => (id ? (BY_ID.get(id) ?? null) : null);

/** Shop items, cheapest first within each level band (the order of items.json). */
export const SHOP_ITEMS = catalog.filter((i) => i.source === 'shop');

/** Every item, for the wardrobe. */
export const ALL_ITEMS = catalog;
