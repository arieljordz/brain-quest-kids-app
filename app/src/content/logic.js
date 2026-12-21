// Pure rules for lessons downloaded from the server (Phase 6.7a): no React Native imports, so they
// run in plain Node tests. The download and the saved copy live in content/updates.js.

import { CONTENT_FORMAT, formatOf } from '../../../shared/content.js';

export { CONTENT_FORMAT };

const ACTIVITY_TYPES = new Set(['multiple_choice', 'drag_drop', 'matching', 'typing']);
const MAX_ACTIVITIES = 15;

const isText = (value, max) =>
  typeof value === 'string' && value.trim() !== '' && value.length <= max;
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** True if an activity has what every screen needs; the activity player handles the rest. */
function activityLooksRight(activity, lessonId) {
  if (!isObject(activity) || !isText(activity.id, 64)) return false;
  if (!activity.id.startsWith(`${lessonId}.`)) return false;
  if (!ACTIVITY_TYPES.has(activity.type)) return false;
  if (!isObject(activity.prompt) || !isText(activity.prompt.text, 400)) return false;
  if (activity.type === 'multiple_choice') {
    const choices = activity.choices;
    if (!Array.isArray(choices) || choices.length < 2 || choices.length > 4) return false;
    if (!choices.some((c) => isObject(c) && c.id === activity.answer)) return false;
  }
  return true;
}

/**
 * A downloaded lesson if the phone can use it, else null: it must replace a lesson the app knows
 * (same ID and world), be in a format this app understands, and have a title, goal and 1–15
 * activities with unique IDs. The server checks lessons fully before publishing; this only keeps
 * a damaged download from reaching the screens.
 */
export function cleanLesson(lesson, bundled) {
  if (!isObject(lesson) || !bundled) return null;
  if (lesson.id !== bundled.id || lesson.worldId !== bundled.worldId) return null;
  if (formatOf(lesson) > CONTENT_FORMAT) return null;
  if (!isText(lesson.title, 80) || !isText(lesson.goal, 300)) return null;
  const { activities } = lesson;
  if (!Array.isArray(activities) || !activities.length || activities.length > MAX_ACTIVITIES) {
    return null;
  }
  if (!activities.every((a) => activityLooksRight(a, lesson.id))) return null;
  if (new Set(activities.map((a) => a.id)).size !== activities.length) return null;
  return lesson;
}

/**
 * The saved lessons after a download: `{ release, lessons }`, or null if the answer isn't usable.
 * Lessons that fail `cleanLesson` are skipped (the phone keeps the version it has). An answer
 * from a server behind the phone (its history was reset) holds every lesson, so it replaces the
 * saved ones.
 */
export function applyUpdate(saved, answer, bundledLesson) {
  if (!isObject(answer) || !Number.isInteger(answer.release) || answer.release < 0) return null;
  if (!Array.isArray(answer.lessons)) return null;
  const lessons = answer.release < saved.release ? {} : { ...saved.lessons };
  for (const lesson of answer.lessons) {
    const clean = cleanLesson(lesson, bundledLesson(lesson?.id));
    if (clean) lessons[clean.id] = clean;
  }
  return { release: answer.release, lessons };
}

/**
 * The saved lessons when the app starts: a newer app build has its own, newer lessons built in,
 * so lessons saved from an older release are dropped.
 */
export function startingState(saved, bundledRelease) {
  if (!saved || !Number.isInteger(saved.release) || saved.release < bundledRelease) {
    return { release: bundledRelease, lessons: {} };
  }
  return { release: saved.release, lessons: isObject(saved.lessons) ? saved.lessons : {} };
}

/** How long after the last check coming back to the app checks again. */
export const CHECK_AGAIN_MS = 10 * 60 * 1000;

/** True if it is time to ask the server again. */
export const isDue = (checkedAt, now = Date.now()) => now - (checkedAt || 0) >= CHECK_AGAIN_MS;
