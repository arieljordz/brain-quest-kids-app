/**
 * The break nudge (GDD §5, decision 6): after about 20 minutes of play, Pip suggests a rest at the
 * next lesson end. It's a nudge, not a lock. Memory only (SRS §6): a fresh app start, or 10
 * minutes away from the app, counts as a break. Pure JS so it can be tested in Node; the root
 * layout reports when the app goes to the background and comes back.
 */

export const NUDGE_AFTER_MS = 20 * 60 * 1000;
export const BREAK_MS = 10 * 60 * 1000;

let playingSince = null;
let awaySince = null;

/** A lesson started: the play time starts counting, if it isn't already. */
export function notePlay(now = Date.now()) {
  playingSince ??= now;
}

/**
 * At a lesson end: true if it's time to suggest a break. Showing it starts the count again, so
 * the next nudge comes about 20 minutes later.
 */
export function takeNudge(now = Date.now()) {
  if (playingSince === null || now - playingSince < NUDGE_AFTER_MS) return false;
  playingSince = now;
  return true;
}

/** The app went to the background (`active` false) or came back (`active` true). */
export function noteAppActive(active, now = Date.now()) {
  if (!active) {
    awaySince ??= now;
    return;
  }
  if (awaySince !== null && now - awaySince >= BREAK_MS) playingSince = null;
  awaySince = null;
}

/** For tests. */
export function resetBreakNudge() {
  playingSince = null;
  awaySince = null;
}
