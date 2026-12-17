import { lessonScore, starsFor } from '../../../shared/stars.js';

/**
 * Turns the activity player's result into the attempt the lesson keeps (SRS: activityId,
 * correct, tries, hintUsed, timeMs). `timeMs` runs from the activity appearing to the child
 * tapping Next.
 */
export function attemptOf(result, timeMs) {
  if (result?.skipped) {
    return { activityId: result.activityId, skipped: true, timeMs: Math.max(0, timeMs) };
  }
  return {
    activityId: result.activityId,
    correct: Boolean(result.correct),
    tries: result.tries,
    hintUsed: Boolean(result.hintShown),
    timeMs: Math.max(0, timeMs),
  };
}

/**
 * The lesson state after the child finishes the current activity. Ignores a result for any
 * activity other than the current one (a double tap on Next, a late callback), so each activity
 * is recorded once.
 */
export function recordAttempt(state, lesson, result, now) {
  const current = lesson.activities[state.index];
  if (!current || state.finished || result?.activityId !== current.id) return state;
  const attempts = [...state.attempts, attemptOf(result, now - state.activityStartedAt)];
  const index = state.index + 1;
  return {
    ...state,
    attempts,
    index,
    activityStartedAt: now,
    finished: index >= lesson.activities.length,
  };
}

/** What the results screen shows. */
export function lessonResults(attempts) {
  const score = lessonScore(attempts);
  return { ...score, stars: starsFor(score.firstTry, score.total) };
}

/** 0 to 1, for the progress bar. */
export function progressOf(index, total) {
  if (!(total > 0)) return 0;
  return Math.min(1, Math.max(0, index / total));
}
