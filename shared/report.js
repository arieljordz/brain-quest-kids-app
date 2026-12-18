'use strict';

/**
 * The parent report's rules (GDD §13, SRS §7.3 GET /report). Accuracy is "right on the first
 * try", over every activity the child answered (skipped ones don't count either way).
 */

/** A skill is judged only once the child has answered this many of its questions. */
const MIN_ANSWERS = 5;
/** First-try accuracy for a "strongest" skill, and below which a skill "needs practice". */
const STRONG_AT = 0.8;
const PRACTICE_BELOW = 0.7;
/** How many skills each list shows. */
const LIST_SIZE = 3;
/** "This week": today and the 6 days before. */
const WEEK_DAYS = 7;

const answered = (a) => a && !a.skipped;
const rightFirstTime = (a) => answered(a) && a.correct === true && a.tries === 1;

/** `{ answered, firstTry, accuracy }` over a list of attempt activities. */
function accuracyOf(activities) {
  const done = (activities ?? []).filter(answered);
  const firstTry = done.filter(rightFirstTime).length;
  return {
    answered: done.length,
    firstTry,
    accuracy: done.length ? firstTry / done.length : null,
  };
}

/**
 * Skill tag → `{ answered, firstTry }`, from attempt activities. `tagsOf(activityId)` gives an
 * activity's skill tags (from the content); an activity no longer in the content counts for none.
 */
function skillCounts(activities, tagsOf) {
  const counts = new Map();
  for (const a of activities ?? []) {
    if (!answered(a)) continue;
    for (const tag of tagsOf(a.activityId) ?? []) {
      const c = counts.get(tag) ?? { answered: 0, firstTry: 0 };
      c.answered += 1;
      if (rightFirstTime(a)) c.firstTry += 1;
      counts.set(tag, c);
    }
  }
  return counts;
}

/**
 * The strongest skills (top 3 at 80%+) and those that need practice (lowest 3 under 70%), each
 * `{ tag, accuracy, answered }`. Skills with fewer than 5 answers aren't judged yet.
 */
function skillHighlights(counts) {
  const judged = [...counts]
    .filter(([, c]) => c.answered >= MIN_ANSWERS)
    .map(([tag, c]) => ({ tag, accuracy: c.firstTry / c.answered, answered: c.answered }));
  const strongest = judged
    .filter((s) => s.accuracy >= STRONG_AT)
    .sort(
      (a, b) => b.accuracy - a.accuracy || b.answered - a.answered || a.tag.localeCompare(b.tag),
    )
    .slice(0, LIST_SIZE);
  const needsPractice = judged
    .filter((s) => s.accuracy < PRACTICE_BELOW)
    .sort(
      (a, b) => a.accuracy - b.accuracy || b.answered - a.answered || a.tag.localeCompare(b.tag),
    )
    .slice(0, LIST_SIZE);
  return { strongest, needsPractice };
}

/** "YYYY-MM-DD" `days` days before `date` ("YYYY-MM-DD"). */
function daysBefore(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - days)).toISOString().slice(0, 10);
}

/** True if `localDate` is today or one of the 6 days before (all "YYYY-MM-DD", same time zone). */
function inLastWeek(localDate, today) {
  return localDate <= today && localDate >= daysBefore(today, WEEK_DAYS - 1);
}

module.exports = {
  MIN_ANSWERS,
  STRONG_AT,
  PRACTICE_BELOW,
  WEEK_DAYS,
  accuracyOf,
  skillCounts,
  skillHighlights,
  daysBefore,
  inLastWeek,
};
