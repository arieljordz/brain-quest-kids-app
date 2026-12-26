/**
 * Speed readings for the map trial (Phase 6.10a), the same for the 3D map and today's map: how long
 * the map took to open, and how many frames a second it draws. They are only shown on the screen,
 * never saved or sent. Pure JS, so they can be tested in Node.
 */

export const NO_FRAMES = { frames: 0, seconds: 0, longest: 0 };
const PAUSE = 2; // a gap this long, in seconds, is the app being in the background

/** Adds one drawn frame, `seconds` after the one before. Runs on either thread. */
export function countFrame(count, seconds) {
  'worklet';
  if (!(seconds > 0) || seconds > PAUSE) return count;
  return {
    frames: count.frames + 1,
    seconds: count.seconds + seconds,
    longest: Math.max(count.longest, seconds),
  };
}

const clock = () => performance.now();

/** The readings of one opening of a map, from now on. */
export function createReadings(now = clock) {
  const from = now();
  const listeners = new Set();
  let settled = false;
  let frames = 0;
  let seconds = 0;
  let state = { openMs: null, fps: null, average: null, lowest: null, longestMs: null };
  const set = (changes) => {
    state = { ...state, ...changes };
    listeners.forEach((fn) => fn());
  };
  return {
    get: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    /** The map is on the screen. */
    opened() {
      if (state.openMs == null) set({ openMs: Math.round(now() - from) });
    },
    /** About a second of frames, from `countFrame`. The first one still has the opening in it. */
    second(count) {
      if (!settled) {
        settled = true;
        return;
      }
      frames += count.frames;
      seconds += count.seconds;
      const fps = Math.round(count.frames / count.seconds);
      set({
        fps,
        average: Math.round(frames / seconds),
        lowest: Math.min(state.lowest ?? fps, fps),
        longestMs: Math.max(state.longestMs ?? 0, Math.round(count.longest * 1000)),
      });
    },
  };
}

let startMs = null;

/** Called when the app shows its first screen. */
export function noteAppShown() {
  if (startMs != null) return;
  const timing = performance.rnStartupTiming;
  const from =
    timing?.startTime ??
    timing?.initializeRuntimeStart ??
    timing?.executeJavaScriptBundleEntryPointStart;
  if (Number.isFinite(from)) startMs = Math.round(clock() - from);
}

/**
 * From the app's own code starting to its first screen, or null if the phone doesn't say. Android
 * needs a moment before that to open the app, which isn't in it.
 */
export const appStartMs = () => startMs;
