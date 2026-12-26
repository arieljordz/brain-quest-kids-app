/**
 * How a 3D map moves (Phase 6.10a): the view along the climb, and the avatar's walk. Both are
 * stepped once per drawn frame, `dt` in seconds. Pure JS, so they can be tested in Node.
 */

const FRICTION = 3.2; // how fast a flick slows down, per second
const GLIDE = 4; // how fast the view glides to a crystal, per second
const REST = 0.02; // speeds and distances this small count as standing still
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Where the camera looks, `d` along the climb from 0 to `end`: dragged, flicked or sent there. */
export function createView(end, start = 0) {
  let d = clamp(start, 0, end);
  let speed = 0;
  let goal = null;
  let dragged = false;
  let wake = () => {};
  return {
    get d() {
      return d;
    },
    get moving() {
      return goal != null || speed !== 0;
    },
    /** True from a drag until `settle()`: lifting the finger is then not a tap on a crystal. */
    get dragged() {
      return dragged;
    },
    settle() {
      dragged = false;
    },
    /** `fn` runs when the view starts to move, to draw again if drawing has stopped. */
    onWake(fn) {
      wake = fn;
    },
    /** A finger on the map stops it, like a scrolling list. */
    hold() {
      speed = 0;
      goal = null;
      dragged = false;
    },
    dragBy(distance) {
      dragged = true;
      d = clamp(d + distance, 0, end);
      wake();
    },
    flick(perSecond) {
      goal = null;
      speed = clamp(perSecond, -60, 60);
      wake();
    },
    goTo(place, atOnce = false) {
      speed = 0;
      goal = clamp(place, 0, end);
      if (atOnce) {
        d = goal;
        goal = null;
      }
      wake();
    },
    step(dt) {
      if (goal != null) {
        d += (goal - d) * (1 - Math.exp(-GLIDE * dt));
        if (Math.abs(goal - d) < REST) {
          d = goal;
          goal = null;
        }
      } else if (speed) {
        d += speed * dt;
        speed *= Math.exp(-FRICTION * dt);
        if (Math.abs(speed) < REST * 10 || d <= 0 || d >= end) speed = 0;
        d = clamp(d, 0, end);
      }
      return d;
    },
  };
}

const HOPS = 3;
const WALK_SECONDS = 1.3;
const STAND = 0.46; // the top of a crystal's stand, above the ground

/** The avatar: on a crystal's stand, or hopping along the road to another one. */
export function createWalker(map, start) {
  let from = start;
  let to = start;
  let t = 1;
  return {
    get walking() {
      return t < 1;
    },
    walkTo(index, atOnce = false) {
      if (index === to) return;
      from = to;
      to = index;
      t = atOnce ? 1 : 0;
    },
    /** `{ x, y, d }`: where the avatar's foot is now. */
    step(dt) {
      t = Math.min(1, t + dt / WALK_SECONDS);
      const a = map.spots[from];
      const b = map.spots[to];
      if (t >= 1) return { x: b.x, y: map.ground(b.x, b.d) + STAND, d: b.d };
      const d = a.d + (b.d - a.d) * t;
      const x = map.roadX(d);
      // Down from one stand, along the road, and up on the next.
      const nearStand = Math.max(1 - t * 5, 1 - (1 - t) * 5, 0);
      const hop = 0.7 * Math.abs(Math.sin(Math.PI * HOPS * t));
      return { x, y: map.ground(x, d) + 0.1 + (STAND - 0.1) * nearStand + hop, d };
    },
  };
}
