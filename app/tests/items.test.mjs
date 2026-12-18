import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { purchaseBlock } from '../../shared/items.js';

const items = JSON.parse(
  readFileSync(new URL('../../content/global/items.json', import.meta.url), 'utf8'),
);
const shop = items.filter((i) => i.source === 'shop');

test('the MVP shop has 20 items in the GDD price bands', () => {
  assert.equal(shop.length, 20);
  assert.equal(
    shop.reduce((t, i) => t + i.price, 0),
    1465,
  );
  for (const i of shop) {
    const band = i.levelRequired === 1 ? [30, 50] : i.levelRequired <= 5 ? [60, 90] : [100, 150];
    assert.ok(i.price >= band[0] && i.price <= band[1], `${i.id} costs ${i.price}`);
  }
});

test('every item can be drawn: an emoji, and a ring color for outfits', () => {
  for (const i of items) {
    assert.ok(i.emoji, `${i.id} has no emoji`);
    if (i.slot === 'outfit') assert.match(i.color ?? '', /^#[0-9A-F]{6}$/i, i.id);
  }
});

test('a new child can afford at least one item after their first lesson', () => {
  // A perfect first lesson gives 35 coins (GDD §8).
  assert.ok(shop.some((i) => purchaseBlock(i, { coins: 35, level: 1, owned: [] }) === null));
});
