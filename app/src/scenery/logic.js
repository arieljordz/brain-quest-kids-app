/**
 * Where things go in a world's scenery (Phase 6.9a). Everything is worked out from the crystals'
 * places on this screen, so scenery never covers the path or a lesson's name, on any phone or
 * tablet. Pure JS, so it can be tested in Node.
 */

/** The time of day each path is shown in: grades 1–2, grades 3–4, grades 5–6. */
export const TIMES = ['morning', 'sunset', 'night'];
export const timeOfPath = (index) => TIMES[index] ?? TIMES[0];

export const ROAD_WIDTH = 28;
const MARGIN = 14; // from the screen's edges
const ROAD_CLEAR = ROAD_WIDTH / 2 + 12;
const NAME_HALF = 74; // half of the widest name, and a little air
// The room a crystal needs: its name and stars are up to 140 wide, the avatar stands above it.
const CRYSTAL_CLEAR = { side: 76, above: 104, below: 114 };

/** The road between two crystals: leaves one going up and arrives at the next going up. */
export function roadSegment(a, b) {
  const mid = (a.top + b.top) / 2;
  return `M${a.left} ${a.top}C${a.left} ${mid} ${b.left} ${mid} ${b.left} ${b.top}`;
}

/** The road's x at height `y`, or null above the last crystal. */
export function roadXAt(points, y) {
  if (!points.length || y < points[points.length - 1].top) return null;
  if (y >= points[0].top) return points[0].left;
  const i = points.findIndex((p, n) => n > 0 && y >= p.top);
  const a = points[i - 1];
  const b = points[i];
  const goal = (a.top - y) / (a.top - b.top);
  let lo = 0;
  let hi = 1;
  for (let n = 0; n < 20; n += 1) {
    const t = (lo + hi) / 2;
    const up = 1.5 * t * (1 - t) ** 2 + 1.5 * t * t * (1 - t) + t ** 3;
    if (up < goal) lo = t;
    else hi = t;
  }
  return a.left + (b.left - a.left) * (3 * lo * lo * (1 - lo) + lo ** 3);
}

/**
 * The gaps `[from, to]` across the screen that are free from `top` down to `bottom`. `above` is the
 * room kept over each crystal.
 */
export function freeSpans(points, width, top, bottom, above = CRYSTAL_CLEAR.above) {
  const blocked = [];
  for (let y = top; y <= bottom + 8; y += 8) {
    const x = roadXAt(points, Math.min(y, bottom));
    if (x != null) blocked.push([x - ROAD_CLEAR, x + ROAD_CLEAR]);
  }
  for (const p of points) {
    if (bottom > p.top - above && top < p.top + CRYSTAL_CLEAR.below) {
      blocked.push([p.left - CRYSTAL_CLEAR.side, p.left + CRYSTAL_CLEAR.side]);
    }
  }
  blocked.sort((a, b) => a[0] - b[0]);
  const spans = [];
  let from = MARGIN;
  for (const [start, end] of blocked) {
    if (start > from) spans.push([from, Math.min(start, width - MARGIN)]);
    from = Math.max(from, end);
  }
  if (from < width - MARGIN) spans.push([from, width - MARGIN]);
  return spans.filter(([a, b]) => b > a);
}

/**
 * Things standing in rows between `from` and `to`, each `size.width` × `size.height` and placed by
 * the middle of its foot. Every free gap gets a row of up to `most`.
 */
export function rowsOf(points, width, { from, to, step, size, most = 5, above }) {
  const placed = [];
  for (let y = from; y <= to; y += step) {
    for (const [a, b] of freeSpans(points, width, y - size.height, y + 4, above)) {
      const count = Math.min(most, Math.floor((b - a) / size.width));
      // Against the edge of the screen, away from the path.
      const start = a <= MARGIN ? a : b - count * size.width;
      for (let i = 0; i < count; i += 1) {
        placed.push({ x: start + (i + 0.5) * size.width, y });
      }
    }
  }
  return placed;
}

/**
 * Like `rowsOf`, but one row level with each crystal, on its open side, and rows on both sides of
 * the long last climb. For worlds whose path stays near the middle, where plain rows find no room.
 * The avatar may pass in front of these.
 */
export function besideCrystals(points, width, { size, most }) {
  const n = points.length;
  const options = { step: size.height + 12, size, most, above: 40 };
  const climb = rowsOf(points, width, {
    ...options,
    from: points[n - 1].top + 118 + size.height,
    to: (points[n - 2]?.top ?? 0) - 44,
  });
  const rows = points
    .slice(0, n - 1)
    .flatMap((p) => rowsOf(points, width, { ...options, from: p.top + 64, to: p.top + 64 }));
  return [...climb, ...rows].sort((a, b) => a.y - b.y || a.x - b.x);
}

/**
 * The map cut into strips: one tall drawing would be too big for some phones to show. Each reaches
 * 2 into the next, so no hairline shows between them.
 */
export function slices(height, size = 480) {
  return Array.from({ length: Math.ceil(height / size) }, (_, i) => ({
    top: i * size,
    height: Math.min(size + 2, height - i * size),
  }));
}

/**
 * How far to move the next crystal's name sideways so the avatar, standing on the crystal below,
 * doesn't cover it, without leaving the screen. 0 when they are far enough apart already.
 */
export function nameShift(point, avatarPoint, width) {
  const gap = point.left - avatarPoint.left;
  const room = (gap < 0 ? point.left : width - point.left) - NAME_HALF;
  return Math.max(0, Math.min(100 - Math.abs(gap), room)) * (gap < 0 ? -1 : 1);
}

/** The crystals still under mist: every one after the next to play. */
export const mistyPoints = (points, current) => points.slice(current + 1);
