import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  OctahedronGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { LAND_HALF, ROAD_HALF, chance, smooth } from './layout.js';
import models from './models.generated.js';

/**
 * The shapes of a 3D map (Phase 6.10a). Everything that never moves is joined into a few big
 * pieces with its colors in the corners, because a phone draws a few big pieces much faster than
 * hundreds of small ones.
 */

const CELL = 0.8;
const STRIP = 20; // rows of cells in one piece of land
const other = new Color();
/** A color between two others. */
const mix = (a, b, t) => new Color(a).lerp(other.set(b), t);

/** Collects triangles into one geometry. */
function piece() {
  const position = [];
  const normal = [];
  const colors = [];
  const uv = [];
  const e1 = new Vector3();
  const e2 = new Vector3();
  const flat = new Vector3();

  const corner = (v, n, tint, at) => {
    position.push(v.x, v.y, v.z);
    normal.push(n.x, n.y, n.z);
    colors.push(tint.r, tint.g, tint.b);
    if (at) uv.push(at[0], at[1]);
  };
  const facing = (p, q, r) =>
    flat.crossVectors(e1.subVectors(q, p), e2.subVectors(r, p)).normalize();

  return {
    corner,
    /** A flat-shaded triangle, corners anticlockwise. `at`: its corners' places on a picture. */
    triangle(p, q, r, tint, at = []) {
      const n = facing(p, q, r);
      corner(p, n, tint, at[0]);
      corner(q, n, tint, at[1]);
      corner(r, n, tint, at[2]);
    },
    /** One of three.js's own shapes, moved into place; `tintOf(normal)` colors each side. */
    shape(geometry, matrix, tintOf) {
      const p = geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) =>
          new Vector3().fromBufferAttribute(p, i + k).applyMatrix4(matrix),
        );
        this.triangle(a, b, c, tintOf(facing(a, b, c)));
      }
    },
    build() {
      const g = new BufferGeometry();
      const set = (name, list, size) =>
        g.setAttribute(name, new BufferAttribute(new Float32Array(list), size));
      set('position', position, 3);
      set('normal', normal, 3);
      set('color', colors, 3);
      if (uv.length) set('uv', uv, 2);
      g.computeBoundingSphere();
      return g;
    },
  };
}

const onGround = (map, x, d, lift = 0) => new Vector3(x, map.ground(x, d) + lift, -d);

/** The land, in strips along the climb so the ones out of sight aren't drawn. */
export function landGeometries(map, c) {
  const columns = Math.round((2 * LAND_HALF) / CELL);
  const rows = Math.ceil((map.to - map.from) / CELL);
  const at = (i, j) => onGround(map, -LAND_HALF + i * CELL, map.from + j * CELL);
  const soil = new Color(c.soil);

  // `d`: the middle of the row of cells, so colors change along straight lines.
  const tintAt = (v, d) => {
    const caves = map.inCaves(d);
    const above = v.y - map.climb(-v.z);
    let tint;
    if (d > map.caves.to - 0.4) {
      const rock = above > 5.4 ? c.snow : above > 1.6 ? c.rockLight : c.rock;
      tint = mix(rock, c.cave, caves * 0.8);
    } else if (caves > 0.05 || above > 0.9) {
      tint = mix(above > 0.9 ? c.caveWall : c.cave, c.caveRim, smooth(2.6, 4.6, above));
    } else {
      tint = new Color(c.hills[Math.abs(Math.floor(d / 2.3)) % c.hills.length]);
    }
    // No two facets are quite the same, like cut paper.
    return tint.multiplyScalar(0.95 + 0.1 * chance(v.x, v.z));
  };

  // The land is a slab: its sides show on a wide tablet. `p` is on the left, seen from outside.
  const side = (land, p, q) => {
    const [below, belowNext] = [p, q].map((v) => new Vector3(v.x, v.y - 5, v.z));
    land.triangle(p, below, q, soil);
    land.triangle(q, below, belowNext, soil);
  };

  const strips = [];
  const middle = new Vector3();
  for (let start = 0; start < rows; start += STRIP) {
    const land = piece();
    for (let j = start; j < Math.min(rows, start + STRIP); j += 1) {
      const rowD = map.from + (j + 0.5) * CELL;
      const add = (p, q, r) =>
        land.triangle(p, q, r, tintAt(middle.copy(p).add(q).add(r).divideScalar(3), rowD));
      for (let i = 0; i < columns; i += 1) {
        const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        // Turning every other square's diagonal keeps the facets from lining up.
        if ((i + j) % 2) {
          add(p, q, r);
          add(p, r, s);
        } else {
          add(p, q, s);
          add(q, r, s);
        }
      }
      side(land, at(0, j + 1), at(0, j));
      side(land, at(columns, j), at(columns, j + 1));
    }
    if (start === 0) {
      for (let i = 0; i < columns; i += 1) side(land, at(i, 0), at(i + 1, 0));
    }
    strips.push(land.build());
  }
  return strips;
}

/** The road: sand up to the crystal at `current`, grey after it. */
export function roadGeometry(map, current, c) {
  const road = piece();
  const openTo = map.spots[current]?.d ?? map.end;
  const step = 0.4;
  const band = (half, lift, open, locked) => {
    const [openTint, lockedTint] = [new Color(open), new Color(locked)];
    const edges = (d) => {
      // Across the road's own direction, so bends keep their width.
      const lean = map.roadX(d + 0.1) - map.roadX(d - 0.1);
      const size = Math.hypot(lean, 0.2);
      const [ax, ad] = [(half * 0.2) / size, (-half * lean) / size];
      return [-1, 1].map((s) => onGround(map, map.roadX(d) + s * ax, d + s * ad, lift));
    };
    const steps = Math.ceil((map.end - map.from) / step);
    let [left, right] = edges(map.from);
    for (let i = 1; i <= steps; i += 1) {
      const d = Math.min(map.end, map.from + i * step);
      const [nextLeft, nextRight] = edges(d);
      const tint = d <= openTo + step / 2 ? openTint : lockedTint;
      road.triangle(left, right, nextRight, tint);
      road.triangle(left, nextRight, nextLeft, tint);
      [left, right] = [nextLeft, nextRight];
    }
  };
  band(ROAD_HALF + 0.14, 0.05, c.road.openEdge, c.road.lockedEdge);
  band(ROAD_HALF, 0.1, c.road.open, c.road.locked);
  return road.build();
}

/**
 * Trees, bushes, grass and rocks, in strips like the land. There are about 50,000 corners, so this
 * uses plain numbers instead of three.js's vectors: many times faster on a phone.
 */
export function modelGeometries(map, placed, c) {
  const pairs = [c.leaves, c.trunk, c.stone];
  const tints = {};
  const tintsOf = (model) => {
    tints[model] ??= models[model].band.flatMap((band, i) =>
      mix(...pairs[band], models[model].shade[i] / 100).toArray(),
    );
    return tints[model];
  };
  const strips = new Map();
  for (const thing of placed) {
    const key = Math.floor((thing.d - map.from) / (CELL * STRIP));
    if (!strips.has(key)) strips.set(key, []);
    strips.get(key).push(thing);
  }

  return [...strips.values()].map((things) => {
    const total = (count) => things.reduce((sum, t) => sum + count(models[t.model]), 0);
    const corners = total((m) => m.band.length);
    const position = new Float32Array(corners * 3);
    const normal = new Float32Array(corners * 3);
    const tint = new Float32Array(corners * 3);
    const index = new Uint32Array(total((m) => m.index.length));
    let corner = 0;
    let next = 0;
    for (const { model, x, d, scale, turn } of things) {
      const m = models[model];
      const y = map.ground(x, d) - 0.05;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const size = scale / 1000;
      tint.set(tintsOf(model), corner * 3);
      for (let i = 0; i < m.index.length; i += 1) index[next + i] = m.index[i] + corner;
      next += m.index.length;
      for (let i = 0; i < m.position.length; i += 3) {
        const at = corner * 3 + i;
        const px = m.position[i];
        const pz = m.position[i + 2];
        const nx = m.normal[i];
        const nz = m.normal[i + 2];
        position[at] = x + (px * cos + pz * sin) * size;
        position[at + 1] = y + m.position[i + 1] * size;
        position[at + 2] = -d + (pz * cos - px * sin) * size;
        normal[at] = (nx * cos + nz * sin) / 100;
        normal[at + 1] = m.normal[i + 1] / 100;
        normal[at + 2] = (nz * cos - nx * sin) / 100;
      }
      corner += m.band.length;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('normal', new BufferAttribute(normal, 3));
    g.setAttribute('color', new BufferAttribute(tint, 3));
    g.setIndex(new BufferAttribute(index, 1));
    g.computeBoundingSphere();
    return g;
  });
}

// The gems of one cluster: across, along, half width, half height, lean.
const CLUSTER = [
  [0, 0, 0.17, 0.62, 0],
  [-0.26, 0.05, 0.12, 0.4, 0.4],
  [0.25, 0.08, 0.13, 0.46, -0.35],
];

/** Clusters of cave gems. They light themselves, so their sides carry the light and shade. */
export function gemGeometry(map, gems, c) {
  const all = piece();
  const gem = new OctahedronGeometry(1, 0);
  const matrix = new Matrix4();
  const spin = new Quaternion();
  const sun = new Vector3(0.45, 0.75, 0.5).normalize();
  for (const { x, d, scale, teal } of gems) {
    const [light, dark] = teal ? c.tealGem : c.gem;
    for (const [across, along, width, height, lean] of CLUSTER) {
      matrix.compose(
        onGround(map, x + across * scale, d + along * scale, height * scale * 0.7),
        spin.setFromEuler(new Euler(0, chance(x, d) * 3, lean)),
        new Vector3(width, height, width).multiplyScalar(scale),
      );
      all.shape(gem, matrix, (n) => mix(dark, light, smooth(-0.7, 0.9, n.dot(sun))));
    }
  }
  return all.build();
}

// The corners of a patch, anticlockwise, and their places on the picture.
const SQUARE = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

/**
 * Squares lying on the ground, for soft shadows and glows: `[{ x, d, size }]`. With `flat` they
 * keep to the climb and hang above bumps and walls, for mist.
 */
export function patchGeometry(map, patches, { lift = 0.09, flat = false } = {}) {
  const all = piece();
  const white = new Color('#ffffff');
  for (const { x, d, size } of patches) {
    const at = (across, along) => {
      const [px, pd] = [x + across * size, d + along * size];
      const y = flat ? map.climb(pd) : map.ground(px, pd);
      return new Vector3(px, y + lift, -pd);
    };
    const middle = at(0, 0);
    SQUARE.forEach((from, i) => {
      const to = SQUARE[(i + 1) % 4];
      all.triangle(middle, at(...from), at(...to), white, [
        [0.5, 0.5],
        from.map((v) => (v + 1) / 2),
        to.map((v) => (v + 1) / 2),
      ]);
    });
  }
  return all.build();
}

/** Clouds and far mountains behind the peak. */
export function skylineGeometry(map, c) {
  const all = piece();
  const ball = new IcosahedronGeometry(1, 1);
  const mountain = new OctahedronGeometry(1, 0);
  const matrix = new Matrix4();
  const straight = new Quaternion();
  const top = map.climb(map.end);

  const puff = (x, y, z, w, h) => {
    matrix.compose(new Vector3(x, y, z), straight, new Vector3(w, h, w * 0.6));
    all.shape(ball, matrix, (n) => mix(c.cloudShade, c.cloud, smooth(-0.8, 0.5, n.y)));
  };
  // Clouds: across, above the last crystal, behind it, size.
  for (const [x, up, back, s] of [
    [-7, 4, 14, 1],
    [8, 7, 20, 1.3],
    [-3, 11, 24, 1.1],
    [13, 2, 16, 1],
  ]) {
    const z = -map.end - back;
    puff(x, top + up, z, 2.2 * s, 0.9 * s);
    puff(x - 1.7 * s, top + up - 0.25, z, 1.3 * s, 0.6 * s);
    puff(x + 1.6 * s, top + up - 0.2, z, 1.5 * s, 0.7 * s);
  }
  // Mountains: across, behind the last crystal, width, height.
  for (const [x, back, w, h] of [
    [-13, 26, 8, 9],
    [12, 30, 10, 11],
    [0, 34, 9, 10],
  ]) {
    matrix.compose(new Vector3(x, top - 5, -map.end - back), straight, new Vector3(w, h, w));
    all.shape(mountain, matrix, (n) => mix(c.farDark, c.far, smooth(-0.6, 0.7, n.x)));
  }
  return all.build();
}
