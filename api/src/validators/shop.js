'use strict';
const { z } = require('zod');

const itemId = z
  .string()
  .min(1)
  .max(64)
  .regex(
    /^item\.(hat|outfit|accessory|pet)\.[a-z0-9-]+$/,
    'must be an item ID like item.hat.cap-red',
  );

/** POST /children/:id/purchases */
const purchaseBody = z.object({ itemId }).strict();

/** PUT /children/:id/equipped: every slot, each an item ID or null. */
const equippedBody = z
  .object({
    hat: itemId.nullable(),
    outfit: itemId.nullable(),
    accessory: itemId.nullable(),
    pet: itemId.nullable(),
  })
  .strict();

module.exports = { purchaseBody, equippedBody };
