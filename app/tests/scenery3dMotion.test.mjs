import test from 'node:test';
import assert from 'node:assert/strict';
import { climbPerPixel, mapLayout } from '../src/scenery3d/layout.js';
import { createView, createWalker } from '../src/scenery3d/motion.js';

const map = mapLayout(
  [
    [0.22, 0.95], [0.55, 0.86], [0.82, 0.76], [0.55, 0.66], [0.22, 0.56],
    [0.45, 0.46], [0.8, 0.36], [0.55, 0.26], [0.22, 0.16], [0.5, 0.05],
  ].map(([x, y], i) => ({ id: `l${i}`, x, y })),
); // prettier-ignore
const run = (thing, seconds) => {
  let last;
  for (let i = 0; i < seconds * 60; i += 1) last = thing.step(1 / 60);
  return last;
};

test('dragging moves the view and never past either end', () => {
  const view = createView(30, 10);
  view.dragBy(4);
  assert.equal(view.d, 14);
  view.dragBy(-100);
  assert.equal(view.d, 0);
  view.dragBy(100);
  assert.equal(view.d, 30);
  assert.equal(view.moving, false);
});

test('a flick slows down and stops, and stops at the end of the map', () => {
  const view = createView(30, 5);
  view.flick(10);
  const d = run(view, 4);
  assert.ok(d > 7 && d < 10, `stopped at ${d}`);
  assert.equal(view.moving, false);
  view.dragBy(12);
  view.flick(1000);
  assert.equal(run(view, 3), 30);
  assert.equal(view.moving, false);
});

test('lifting the finger after a drag is not a tap', () => {
  const view = createView(30, 5);
  view.hold();
  assert.equal(view.dragged, false);
  view.dragBy(2);
  assert.equal(view.dragged, true);
  view.settle();
  assert.equal(view.dragged, false);
});

test('the view glides to a crystal, and a finger stops it', () => {
  const view = createView(30, 0);
  view.goTo(12);
  assert.equal(run(view, 3), 12);
  view.goTo(30);
  run(view, 0.1);
  view.hold();
  const held = view.d;
  assert.equal(run(view, 1), held);
  assert.ok(held < 30);
});

test('with reduced motion the view and avatar are there at once', () => {
  const view = createView(30, 0);
  view.goTo(20, true);
  assert.equal(view.d, 20);
  assert.equal(view.moving, false);
  const walker = createWalker(map, 0);
  walker.walkTo(4, true);
  assert.equal(walker.step(0).d, map.spots[4].d);
});

test('moving wakes a map that has stopped drawing', () => {
  const view = createView(30, 0);
  let woken = 0;
  view.onWake(() => (woken += 1));
  view.dragBy(1);
  view.flick(3);
  view.goTo(5);
  assert.equal(woken, 3);
});

test('the avatar hops along the road from one stand to the next, never into the ground', () => {
  const walker = createWalker(map, 2);
  const start = walker.step(0);
  assert.equal(start.x, map.spots[2].x);
  walker.walkTo(3);
  let before = start;
  let highest = 0;
  while (walker.walking) {
    const now = walker.step(1 / 60);
    assert.ok(now.d >= before.d);
    assert.ok(now.y >= map.ground(now.x, now.d) + 0.09);
    assert.ok(Math.abs(now.y - before.y) < 0.35, 'it jumps');
    assert.ok(Math.abs(now.x - map.roadX(now.d)) < 0.05);
    highest = Math.max(highest, now.y - map.ground(now.x, now.d));
    before = now;
  }
  assert.ok(highest > 0.6);
  assert.equal(before.x, map.spots[3].x);
});

test('the land keeps up with the finger all along the climb', () => {
  for (let d = 0; d <= map.end; d += 2) {
    const screen = 640 * climbPerPixel(map, d, 0.6, 640);
    assert.ok(screen > 8 && screen < 45, `a swipe the height of the screen moves ${screen}`);
  }
});
