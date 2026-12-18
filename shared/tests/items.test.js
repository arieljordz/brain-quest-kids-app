'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  NOTHING_EQUIPPED,
  fullEquipped,
  purchaseBlock,
  toggleItem,
  wrongSlot,
} = require('../items');

const cap = { id: 'item.hat.cap', slot: 'hat', source: 'shop', price: 30, levelRequired: 1 };
const crown = { id: 'item.hat.crown', slot: 'hat', source: 'shop', price: 140, levelRequired: 10 };
const quill = { id: 'item.accessory.quill', slot: 'accessory', source: 'quest', levelRequired: 1 };
const byId = new Map([cap, crown, quill].map((i) => [i.id, i]));
const itemOf = (id) => byId.get(id);

test('a child can buy an item with enough coins at a high enough level', () => {
  assert.equal(purchaseBlock(cap, { coins: 30, level: 1, owned: [] }), null);
});

test('buying is blocked for the right reason', () => {
  assert.equal(purchaseBlock(cap, { coins: 29, level: 1, owned: [] }), 'coins');
  assert.equal(purchaseBlock(crown, { coins: 999, level: 9, owned: [] }), 'level');
  assert.equal(purchaseBlock(cap, { coins: 99, level: 1, owned: [cap.id] }), 'owned');
  assert.equal(purchaseBlock(quill, { coins: 999, level: 20, owned: [] }), 'not-for-sale');
  assert.equal(purchaseBlock(undefined, { coins: 999 }), 'not-for-sale');
  // Owned comes before level and coins: an owned item just says "owned".
  assert.equal(purchaseBlock(crown, { coins: 0, level: 1, owned: [crown.id] }), 'owned');
});

test('worn items must be owned and in their own slot', () => {
  const owned = [cap.id, quill.id];
  assert.equal(wrongSlot({ hat: cap.id, accessory: quill.id }, owned, itemOf), null);
  assert.equal(wrongSlot(NOTHING_EQUIPPED, [], itemOf), null);
  assert.equal(wrongSlot({ hat: crown.id }, owned, itemOf), 'hat'); // not owned
  assert.equal(wrongSlot({ pet: cap.id }, owned, itemOf), 'pet'); // wrong slot
  assert.equal(wrongSlot({ outfit: 'item.outfit.nope' }, owned, itemOf), 'outfit'); // unknown
});

test('tapping an item wears it, and tapping it again takes it off', () => {
  const on = toggleItem(NOTHING_EQUIPPED, cap);
  assert.deepEqual(on, { hat: cap.id, outfit: null, accessory: null, pet: null });
  assert.deepEqual(toggleItem(on, crown).hat, crown.id); // swaps the hat
  assert.deepEqual(toggleItem(on, cap), fullEquipped({}));
});
