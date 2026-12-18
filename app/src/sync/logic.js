// Pure rules for saving progress to the server (SRS §7.3): no React Native imports, so they run in
// plain Node tests. The queue and the requests live in sync/index.js.

import { EMPTY_PROGRESS, localDateOf } from '../lesson/progress.js';

export { localDateOf };

/**
 * A random ID for one finished lesson run: the server's idempotency key, so a result sent twice is
 * counted once. Only needs to be unique, not secret.
 */
export function newResultId(random = Math.random) {
  const hex = (n) =>
    Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${hex(4)}-${hex(12)}`;
}

/**
 * The body of POST /children/:id/lesson-results for a finished run. Rewards aren't sent: the
 * server works them out itself.
 */
export function lessonResultBody({
  id,
  lessonId,
  contentVersion,
  attempts,
  startedAt,
  finishedAt,
}) {
  return {
    clientResultId: id,
    lessonId,
    contentVersion,
    startedAt: new Date(startedAt).toISOString(),
    finishedAt: new Date(finishedAt).toISOString(),
    localDate: localDateOf(finishedAt),
    activities: attempts.map((a) =>
      a.skipped
        ? { activityId: a.activityId, skipped: true, timeMs: Math.round(a.timeMs ?? 0) }
        : {
            activityId: a.activityId,
            correct: Boolean(a.correct),
            tries: a.tries,
            hintUsed: Boolean(a.hintUsed),
            timeMs: Math.round(a.timeMs ?? 0),
          },
    ),
  };
}

/**
 * What to do with a queued result after a failed send:
 * - "retry": a connection problem or a server hiccup, so keep it and try again later;
 * - "drop": the server will never take it (an old app version's lesson, a deleted child), so
 *   retrying would only block the queue.
 */
export function afterFailure(error) {
  const status = error?.status ?? 0;
  if (status === 0 || status === 408 || status === 429 || status >= 500) return 'retry';
  // A session that's over logs the parent out; the results wait for the next login.
  if (status === 401) return 'retry';
  return 'drop';
}

/** Wait before the next try: 15 s, 30 s, 1 min … up to 10 minutes. */
export function retryDelayMs(failures) {
  return Math.min(10 * 60 * 1000, 15000 * 2 ** Math.max(0, failures - 1));
}

/**
 * A child's progress on this device, rebuilt from the server's copy (GET /progress). The server
 * is the authority for stats, lessons, quests and items; what only this device tracks (which
 * level-ups were celebrated, which quests the guide has told about) is kept, and completed quests
 * count as told.
 */
export function progressFromServer(server, local) {
  const before = { ...EMPTY_PROGRESS, ...local };
  const quests = Object.fromEntries(
    (server?.quests ?? [])
      .filter((q) => q.completedAt)
      .map((q) => [q.questId, { completedAt: Date.parse(q.completedAt) || 0 }]),
  );
  const questsGiven = { ...before.questsGiven };
  for (const id of Object.keys(quests)) questsGiven[id] = true;
  return {
    ...before,
    xp: server?.stats?.xp ?? 0,
    coins: server?.stats?.coins ?? 0,
    lessons: Object.fromEntries(
      (server?.lessons ?? []).map((l) => [
        l.lessonId,
        { bestStars: l.bestStars, completions: l.completions },
      ]),
    ),
    // A restored child shouldn't see celebrations for levels they reached before.
    celebratedLevel: Math.max(before.celebratedLevel ?? 1, server?.stats?.level ?? 1),
    quests,
    questsGiven,
    items: [...(server?.inventory?.owned ?? [])],
    achievements: Object.fromEntries(
      (server?.achievements ?? []).map((a) => [
        a.achievementId,
        { unlockedAt: Date.parse(a.unlockedAt) || 0 },
      ]),
    ),
    daysPlayed: server?.stats?.daysPlayed ?? 0,
    lastDayPlayed: server?.stats?.lastDayPlayed ?? null,
    retrySuccesses: server?.stats?.retrySuccesses ?? 0,
    equipped: {
      hat: server?.inventory?.equipped?.hat ?? null,
      outfit: server?.inventory?.equipped?.outfit ?? null,
      accessory: server?.inventory?.equipped?.accessory ?? null,
      pet: server?.inventory?.equipped?.pet ?? null,
    },
  };
}

/**
 * Wraps an async function so only one run happens at a time: calls during a run get that run's
 * promise. The slot is cleared in .finally(), which always runs after it is set, even when the run
 * finishes without awaiting anything.
 */
export function oneAtATime(run) {
  let current = null;
  return (...args) => {
    current ??= Promise.resolve()
      .then(() => run(...args))
      .finally(() => {
        current = null;
      });
    return current;
  };
}
