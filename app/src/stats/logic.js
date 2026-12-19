/**
 * Group numbers (Phase 6.0b, SRS §7.4): pure rules, tested in tests/stats.test.mjs.
 * The server only sends counts of at least `minimum` installs; the app checks again, so a small
 * number never shows even from a wrong answer.
 */

export const GROUP_MINIMUM = 10;
/** The phone asks for new numbers at most this often. */
export const REFRESH_MS = 60 * 60 * 1000;

const countsOf = (value, minimum) =>
  Object.fromEntries(
    Object.entries(value && typeof value === 'object' ? value : {}).filter(
      ([id, n]) => typeof id === 'string' && Number.isInteger(n) && n >= minimum,
    ),
  );

/** The server's answer, kept only if it has the expected shape. Returns null otherwise. */
export function cleanStats(body) {
  if (!body || typeof body !== 'object') return null;
  const minimum = Math.max(
    GROUP_MINIMUM,
    Number.isInteger(body.minimum) ? body.minimum : GROUP_MINIMUM,
  );
  return { worlds: countsOf(body.worlds, minimum), lessons: countsOf(body.lessons, minimum) };
}

/** A count to show, or null when there is none (or too few). */
export function groupCount(counts, id) {
  const n = counts?.[id];
  return Number.isInteger(n) && n >= GROUP_MINIMUM ? n : null;
}

/** True when the numbers are older than an hour (or were never fetched). */
export const isStale = (fetchedAt, now = Date.now()) => !fetchedAt || now - fetchedAt >= REFRESH_MS;

/** 1240 → "1,240" (no Intl needed). */
export const formatCount = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
