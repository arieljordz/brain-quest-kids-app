import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gemGeometry,
  landGeometries,
  modelGeometries,
  patchGeometry,
  roadGeometry,
  skylineGeometry,
} from '../src/scenery3d/geometry.js';
import { ROAD_HALF, cameraAt, mapLayout, numeriaScenery } from '../src/scenery3d/layout.js';
import { NUMERIA_MORNING } from '../src/scenery3d/palettes.js';

// Numeria's grades 1–2 crystals, and the same path with some moved in the content editor.
const nodes = (list) => list.map(([x, y], i) => ({ id: `l${i}`, x, y }));
const NUMERIA = nodes([
  [0.22, 0.95], [0.55, 0.86], [0.82, 0.76], [0.55, 0.66], [0.22, 0.56],
  [0.45, 0.46], [0.8, 0.36], [0.55, 0.26], [0.22, 0.16], [0.5, 0.05],
]); // prettier-ignore
const MOVED = nodes([
  [1, 1], [0, 0.9], [0.9, 0.7], [0.1, 0.68], [0.5, 0.5],
  [0.5, 0.45], [0, 0.3], [1, 0.2], [0.4, 0.1], [0, 0],
]); // prettier-ignore

const HALF_WIDTHS = {
  pineSmall: 0.33, pineTall: 0.4, roundTree: 0.7, bushRound: 0.3, bushPointed: 0.4,
  grassWide: 0.25, grassTall: 0.15, boulder: 0.35, stone: 0.5, spire: 0.6,
}; // prettier-ignore

for (const [name, list] of Object.entries({ NUMERIA, MOVED })) {
  test(`3D scenery keeps off the road and crystals: ${name}`, () => {
    const map = mapLayout(list);
    const { models, gems } = numeriaScenery(map);
    assert.ok(models.length > 100, `only ${models.length} models`);
    assert.ok(gems.length > 8, `only ${gems.length} gems`);
    for (const { model, x, d } of [...models, ...gems]) {
      if (d <= map.end) {
        assert.ok(Math.abs(map.roadX(d) - x) > ROAD_HALF, `${model ?? 'gem'} at ${x},${d}: on road`);
      }
      for (const s of map.spots) {
        const away = Math.hypot(s.x - x, s.d - d);
        assert.ok(away > 0.92 + Math.min(0.33, HALF_WIDTHS[model] ?? 0.3), `${model} in a crystal`);
      }
    }
  });

  test(`the 3D road is on the ground, climbs and reaches every crystal: ${name}`, () => {
    const map = mapLayout(list);
    for (const s of map.spots) assert.ok(Math.abs(map.roadX(s.d) - s.x) < 0.01);
    for (let d = map.from; d < map.end; d += 0.5) {
      assert.ok(map.climb(d + 0.5) > map.climb(d));
      const x = map.roadX(d);
      if (Math.abs(x) < 3.4) assert.ok(Math.abs(map.ground(x, d) - map.climb(d)) < 0.01);
    }
  });

  test(`every 3D shape is made of real numbers: ${name}`, () => {
    const map = mapLayout(list);
    const { models, gems } = numeriaScenery(map);
    const c = NUMERIA_MORNING;
    const shapes = [
      ...landGeometries(map, c),
      ...modelGeometries(map, models, c),
      roadGeometry(map, 4, c),
      gemGeometry(map, gems, c),
      patchGeometry(map, map.spots.map((s) => ({ ...s, size: 1 }))),
      skylineGeometry(map, c),
    ];
    let triangles = 0;
    for (const shape of shapes) {
      for (const key of ['position', 'normal', 'color']) {
        assert.ok(shape.getAttribute(key).array.every(Number.isFinite), `${key} is broken`);
      }
      triangles += shape.getAttribute('position').count / 3;
    }
    assert.ok(triangles < 90000, `${triangles} triangles are too many for a phone`);
  });
}

test('the land faces up, so it can be seen from above', () => {
  const map = mapLayout(NUMERIA);
  const [first] = landGeometries(map, NUMERIA_MORNING);
  const n = first.getAttribute('normal');
  let up = 0;
  for (let i = 0; i < n.count; i += 1) if (n.getY(i) > 0.3) up += 1;
  assert.ok(up > n.count * 0.8);
});

test('the road turns to sand up to the crystal to play next', () => {
  const map = mapLayout(NUMERIA);
  const reds = (current) => {
    const tints = roadGeometry(map, current, NUMERIA_MORNING).getAttribute('color');
    let open = 0;
    for (let i = 0; i < tints.count; i += 1) if (tints.getX(i) > tints.getZ(i) * 1.5) open += 1;
    return open;
  };
  assert.ok(reds(0) > 0);
  assert.ok(reds(5) > reds(0));
  assert.equal(reds(9), reds(10)); // finished: all sand
});

test('the camera stays above the ground and fits the path on any screen', () => {
  const map = mapLayout(NUMERIA);
  for (const aspect of [0.5, 0.67, 1, 1.6]) {
    for (let d = 0; d <= map.end; d += 1) {
      const { position, target, fov } = cameraAt(map, d, aspect);
      assert.ok(position[1] > map.ground(0, -position[2]) + 2);
      const away = Math.hypot(position[1] - map.climb(d), position[2] - target[2]);
      const half = away * Math.tan((fov * Math.PI) / 360) * aspect;
      assert.ok(half > 3.5, `only ${half} fits at ${aspect}`);
    }
  }
});
