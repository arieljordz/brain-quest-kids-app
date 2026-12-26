import { roadXAt } from '../scenery/logic.js';

/**
 * Where everything stands on a 3D map (Phase 6.10a), worked out from the crystals' x/y in the
 * content like the drawn maps, so scenery keeps off the path wherever the owner moves a crystal.
 * Pure JS, so it can be tested in Node.
 *
 * `x` runs across the map, 0 in the middle. `d` is how far along the climb something is: 0 at the
 * first crystal. The ground's height comes from `ground(x, d)`.
 */

export const LAND_HALF = 8; // from the middle of the land to its edge
export const ROAD_HALF = 0.5;
const STEP = 4.6; // along the climb, for each crystal
const PATH_WIDTH = 7; // crystals stand within this
const BEFORE = 9; // land in front of the first crystal
const AFTER = 15; // and behind the last one: the peak
const WALL = 4.5; // where the cave walls start, from the middle

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** An unchanging "random" number from 0 to 1 for a place. */
export const chance = (a, b = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function mapLayout(nodes) {
  const length = Math.max(1, nodes.length - 1) * STEP;
  const lowest = Math.max(0, ...nodes.map((n) => n.y));
  const spots = nodes.map((n) => ({ x: (n.x - 0.5) * PATH_WIDTH, d: length * (lowest - n.y) }));
  const end = spots.at(-1)?.d ?? 0;
  const caves = { from: end * 0.42, to: end * 0.8 };
  // The drawn maps' road rule, with `d` going up the map.
  const road = spots.map((s) => ({ left: s.x, top: -s.d }));
  const roadX = (d) => roadXAt(road, -Math.min(d, end)) ?? 0;

  // Gentle in the forest, steeper to the last crystal, then level up to the foot of the peak.
  const climb = (d) => {
    const up = Math.min(d, end + 1);
    return 0.24 * up + 0.0035 * Math.max(0, up) ** 2;
  };

  /** How deep in the caves `d` is: 0 outside, 1 inside. The way in is a cliff. */
  const inCaves = (d) =>
    smooth(caves.from - 0.5, caves.from + 0.5, d) * (1 - smooth(caves.to - 1, caves.to + 1.5, d));

  function ground(x, d) {
    const offRoad = smooth(1, 2.6, Math.abs(x - roadX(d)));
    const bumps = 0.22 * Math.sin(x * 1.3 + d * 0.7) + 0.16 * Math.sin(d * 1.7 - x * 0.9);
    const wall =
      inCaves(d) *
      smooth(WALL - 0.5, WALL + 0.6, Math.abs(x)) *
      (2.6 + 1.6 * chance(Math.round(d * 0.8), x < 0 ? 1 : 2) + 0.35 * (Math.abs(x) - WALL));
    const toPeak = Math.hypot(x + 1.2, d - end - 9);
    const peak = Math.max(0, 5.6 - toPeak) * 1.55 * smooth(end + 2, end + 4, d);
    return climb(d) + offRoad * bumps + wall + peak;
  }

  /** True when a thing `r` wide around its middle stands clear of the road and the crystals. */
  const isFree = (x, d, r) => {
    for (let at = d - r; at <= d + r; at += 0.25) {
      if (at <= end && Math.abs(roadX(at) - x) < ROAD_HALF + 0.25 + r) return false;
    }
    return spots.every((s) => Math.hypot(s.x - x, s.d - d) > 1.25 + r);
  };

  /** Even rows of places from `from` to `to`, skipping any that aren't free. */
  const rows = ({ from, to, step, gap, r, half = LAND_HALF - 1 }) => {
    const places = [];
    const count = Math.floor(half / gap);
    for (let row = 0, d = from; d <= to; row += 1, d += step) {
      for (let i = -count; i <= count; i += 1) {
        if (isFree(i * gap, d, r)) places.push({ x: i * gap, d, row, i });
      }
    }
    return places;
  };

  return {
    spots,
    end,
    caves,
    from: -BEFORE,
    to: end + AFTER,
    roadX,
    climb,
    inCaves,
    ground,
    isFree,
    rows,
  };
}

/** Numeria's scenery: `models` as `[{ model, x, d, scale, turn }]`, and the glowing `gems`. */
export function numeriaScenery(map) {
  const { from, end, caves, rows, isFree, roadX } = map;
  const models = [];
  const gems = [];
  const put = (model, x, d, scale) =>
    models.push({ model, x, d, scale, turn: chance(x, d) * 2 * Math.PI });
  const forest = { to: caves.from - 1.8, step: 2.3 };

  // The number forest: pines in counted rows, a tall row after two small ones.
  for (const { x, d, row } of rows({ ...forest, from: from + 1.5, gap: 1.35, r: 0.5 })) {
    if (row % 3 === 2) put('pineTall', x, d, 0.31);
    else put('pineSmall', x, d, 0.33);
  }
  // Between the rows: a few round trees at the sides, bushes and grass.
  for (const { x, d } of rows({ ...forest, from: from + 2.65, gap: 1.1, r: 0.3 })) {
    const pick = chance(x + 3, d);
    if (Math.abs(x) > 4 && pick < 0.22) put('roundTree', x, d, 0.42);
    else if (pick < 0.3) put('bushRound', x, d, 0.5);
    else if (pick < 0.42) put('bushPointed', x, d, 0.45);
    else if (pick < 0.62) put('grassWide', x, d, 0.8);
    else if (pick < 0.75) put('grassTall', x, d, 0.6);
  }
  // The caves: spires along the walls, boulders and glowing gems on the floor.
  for (let d = caves.from + 0.8, i = 0; d < caves.to; d += 1.9, i += 1) {
    for (const side of [-1, 1]) {
      const x = side * (WALL - 0.1 + 0.5 * chance(d, side));
      if (isFree(x, d, 0.5)) {
        put(i % 3 === 1 ? 'stone' : 'spire', x, d, 0.42 + 0.2 * chance(side, d));
      }
    }
  }
  const floor = { from: caves.from + 1.2, to: caves.to, step: 2.1, gap: 1.3, half: WALL - 0.6 };
  for (const { x, d, row, i } of rows({ ...floor, r: 0.45 })) {
    const pick = chance(x, d + 5);
    if (pick < 0.5) {
      gems.push({ x, d, scale: 0.75 + 0.5 * chance(d, x), teal: (row + i) % 2 === 0 });
    } else if (pick < 0.7) put('boulder', x, d, 0.32);
  }
  // The climb to the peak: rocks and a last few gems.
  for (const { x, d } of rows({ from: caves.to + 2, to: end + 3, step: 2, gap: 1.6, r: 0.5 })) {
    const pick = chance(x, d + 9);
    if (pick < 0.2) put('boulder', x, d, 0.4);
    else if (pick < 0.38) put('stone', x, d, 0.36);
    else if (pick < 0.5) put('spire', x, d, 0.32);
    else if (pick < 0.62) gems.push({ x, d, scale: 0.7, teal: x < 0 });
  }
  // A big gem at each side of the way into the caves.
  for (const side of [-1, 1]) {
    const x = roadX(caves.from) + side * 1.7;
    if (isFree(x, caves.from, 0.4)) gems.push({ x, d: caves.from, scale: 1.2, teal: side < 0 });
  }
  return { models, gems };
}

/** Where the camera looks at `d` along the climb. Near the peak it sinks and looks up at the sky. */
export function cameraAt(map, d, aspect) {
  const fov = 45;
  const atTop = smooth(map.end * 0.8, map.end, d);
  const tilt = 0.66 - 0.34 * atTop;
  // Far enough to fit the path's width, on a narrow phone or a wide tablet.
  const half = Math.tan((fov * Math.PI) / 360);
  const distance = Math.max(12, 4.4 / (half * Math.min(aspect, 1)));
  const target = [0, map.climb(d) + 0.6, -d];
  const position = [
    0,
    target[1] + distance * Math.sin(tilt),
    target[2] + distance * Math.cos(tilt),
  ];
  return { fov, target: [0, target[1] + 2.4 * atTop, target[2]], position };
}

/** How far along the climb the map moves for each pixel a finger does, so the land follows it. */
export function climbPerPixel(map, d, aspect, screenHeight) {
  const { fov, target, position } = cameraAt(map, d, aspect);
  const [up, back] = [position[1] - target[1], position[2] - target[2]];
  const distance = Math.hypot(up, back);
  const inPixel = (2 * distance * Math.tan((fov * Math.PI) / 360)) / screenHeight;
  const slope = (map.climb(d + 0.5) - map.climb(d - 0.5)) / 1;
  return inPixel / Math.max(0.35, (up + slope * back) / distance);
}
