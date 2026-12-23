import test from 'node:test';
import assert from 'node:assert/strict';
import {
  besideCrystals,
  freeSpans,
  mistyPoints,
  nameShift,
  roadXAt,
  rowsOf,
  slices,
  timeOfPath,
} from '../src/scenery/logic.js';

// Numeria's crystals on a 360-wide phone and an 800-wide tablet, as WorldMap places them.
const XY = [
  [0.22, 0.95], [0.55, 0.86], [0.82, 0.76], [0.55, 0.66], [0.22, 0.56],
  [0.45, 0.46], [0.8, 0.36], [0.55, 0.26], [0.22, 0.16], [0.5, 0.05],
]; // prettier-ignore
const HEIGHT = 1608;
const placed = (width) =>
  XY.map(([x, y]) => ({ left: 54 + x * (width - 108), top: 108 + y * (HEIGHT - 216) }));

test('each path has its time of day; an extra path falls back to morning', () => {
  assert.deepEqual([0, 1, 2, 3, -1].map(timeOfPath), [
    'morning', 'sunset', 'night', 'morning', 'morning',
  ]); // prettier-ignore
});

test('the road passes through every crystal and stops at the last one', () => {
  const points = placed(360);
  for (const p of points) assert.ok(Math.abs(roadXAt(points, p.top) - p.left) < 0.5);
  assert.equal(roadXAt(points, points.at(-1).top - 1), null);
  assert.equal(roadXAt(points, HEIGHT), points[0].left);
});

for (const width of [320, 360, 800]) {
  test(`scenery keeps off the road, crystals and names at ${width} wide`, () => {
    const points = placed(width);
    const size = { width: 32, height: 48 };
    const trees = rowsOf(points, width, { from: 1050, to: HEIGHT - 10, step: 66, size });
    assert.ok(trees.length >= 8, `only ${trees.length} trees`);
    for (const { x, y } of trees) {
      assert.ok(x - 16 >= 0 && x + 16 <= width);
      for (let at = y - size.height; at <= y; at += 4) {
        assert.ok(Math.abs(roadXAt(points, at) - x) >= 14 + 16, `tree ${x},${y} on the road`);
      }
      for (const p of points) {
        const nameArea = y > p.top - 38 && y - size.height < p.top + 110;
        assert.ok(!nameArea || Math.abs(p.left - x) >= 70 + 16, `tree ${x},${y} on a name`);
      }
    }
  });
}

test('free gaps never overlap and stay on screen', () => {
  const spans = freeSpans(placed(360), 360, 1100, 1150);
  spans.forEach(([a, b], i) => {
    assert.ok(a >= 14 && b <= 346 && b > a);
    if (i) assert.ok(a >= spans[i - 1][1]);
  });
});

test('strips cover the whole map, each reaching just into the next', () => {
  const strips = slices(1608, 480);
  assert.deepEqual(strips.map((s) => s.top), [0, 480, 960, 1440]);
  assert.deepEqual(strips.map((s) => s.height), [482, 482, 482, 168]);
});

test('mist lies past the next crystal only, and is gone when the path is finished', () => {
  assert.deepEqual(mistyPoints(['a', 'b', 'c'], 0), ['b', 'c']);
  assert.deepEqual(mistyPoints(['a', 'b', 'c'], 2), []);
});

test('the next name moves away from the avatar only when they are close', () => {
  assert.equal(nameShift({ left: 167 }, { left: 109 }, 360), 42);
  assert.equal(nameShift({ left: 109 }, { left: 167 }, 360), -35);
  assert.equal(nameShift({ left: 260 }, { left: 109 }, 360), 0);
});

test('a path near the middle still gets something beside every crystal', () => {
  // Hearthvale's crystals on a 360-wide phone.
  const near = [
    [0.32, 0.95], [0.7, 0.86], [0.36, 0.77], [0.72, 0.68], [0.3, 0.59],
    [0.68, 0.5], [0.34, 0.41], [0.72, 0.32], [0.38, 0.22], [0.5, 0.06],
  ].map(([x, y]) => ({ left: 54 + x * 252, top: 108 + y * 1392 })); // prettier-ignore
  const size = { width: 60, height: 62 };
  const things = besideCrystals(near, 360, { size, most: 2 });
  assert.ok(things.length >= 9, `only ${things.length}`);
  for (const { x, y } of things) {
    assert.ok(x - 30 >= 0 && x + 30 <= 360);
    for (const p of near) {
      const nameArea = y > p.top - 38 && y - size.height < p.top + 110;
      assert.ok(!nameArea || Math.abs(p.left - x) >= 70 + 30, `${x},${y} on a name`);
    }
    for (let at = y - size.height; at <= y; at += 4) {
      const road = roadXAt(near, at);
      assert.ok(road == null || Math.abs(road - x) >= 14 + 30, `${x},${y} on the road`);
    }
  }
});
