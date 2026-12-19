// Pure rules for sending anonymous play results to the server (SRS §7): no React Native imports,
// so they run in plain Node tests. The queue and the requests live in sync/index.js.

import { levelProgress, localDateOf } from '../lesson/progress.js';

export { localDateOf };

/**
 * A random ID for one finished lesson run, so a result sent twice is counted once. Only needs to
 * be unique, not secret.
 */
export function newResultId(random = Math.random) {
  const hex = (n) =>
    Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${hex(4)}-${hex(12)}`;
}

/**
 * The body of POST /installs/:installId/lesson-results for a finished run, with the player's level,
 * quests and badges so far (`progress`, after this run). Nothing in it says who plays: no name or
 * avatar. Stars aren't sent: the server works them out from the answers.
 */
export function lessonResultBody({
  id,
  lessonId,
  contentVersion,
  appVersion,
  attempts,
  startedAt,
  finishedAt,
  progress,
}) {
  return {
    clientResultId: id,
    lessonId,
    contentVersion,
    appVersion,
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
    level: levelProgress(progress?.xp ?? 0).level,
    quests: Object.keys(progress?.quests ?? {}),
    badges: Object.keys(progress?.achievements ?? {}),
  };
}

/**
 * What to do with a queued result after a failed send:
 * - "retry": a connection problem or a server hiccup, so keep it and try again later;
 * - "drop": the server will never take it (e.g. a lesson an old app version had), so retrying
 *   would only block the queue.
 */
export function afterFailure(error) {
  const status = error?.status ?? 0;
  if (status === 0 || status === 408 || status === 429 || status >= 500) return 'retry';
  return 'drop';
}

/** Wait before the next try: 15 s, 30 s, 1 min … up to 10 minutes. */
export function retryDelayMs(failures) {
  return Math.min(10 * 60 * 1000, 15000 * 2 ** Math.max(0, failures - 1));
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
