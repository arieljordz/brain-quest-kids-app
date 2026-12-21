// Pure rules for content downloaded from the server (Phases 6.7a–6.7c): no React Native imports,
// so they run in plain Node tests. The download and the saved copy live in content/updates.js.

import { CONTENT_FORMAT, formatOf } from '../../../shared/content.js';
import { worldPaths } from '../../../shared/paths.js';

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

const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const idsOf = (list) => list.map((x) => x?.id);
const sameIds = (a, b) => a.length === b.length && a.every((id, i) => id === b[i]);
const isSpot = (n) => typeof n === 'number' && n >= 0 && n <= 1;
const COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * A downloaded world if the phone can use it, else null (Phase 6.7c). Its text, colors and map
 * spots may change; its paths and lessons may not (a new lesson needs a new app build), so they
 * must match the built-in world, in the same order.
 */
export function cleanWorld(world, bundled) {
  if (!isObject(world) || !bundled || world.id !== bundled.id) return null;
  if (!isText(world.name, 60)) return null;
  if (world.description !== undefined && !isText(world.description, 300)) return null;
  if (!isObject(world.guide) || !isText(world.guide.name, 40)) return null;
  if (!isObject(world.theme)) return null;
  if (!COLOR.test(world.theme.primaryColor) || !COLOR.test(world.theme.secondaryColor)) return null;
  const paths = worldPaths(world);
  const builtIn = worldPaths(bundled);
  if (!sameIds(idsOf(paths), idsOf(builtIn))) return null;
  for (let i = 0; i < paths.length; i += 1) {
    const { lessons } = paths[i];
    if (!Array.isArray(lessons) || !sameIds(idsOf(lessons), idsOf(builtIn[i].lessons))) {
      return null;
    }
    if (!lessons.every((l) => isSpot(l.x) && isSpot(l.y))) return null;
  }
  return world;
}

/** Downloaded quests if usable: the same quests as built in (text, goals and XP may change). */
export function cleanQuests(quests, bundled) {
  if (!Array.isArray(quests) || !Array.isArray(bundled)) return null;
  if (!sameIds(idsOf(quests), idsOf(bundled))) return null;
  const ok = quests.every(
    (q) =>
      isObject(q) &&
      isText(q.title, 80) &&
      isObject(q.goal) &&
      isText(q.goal.type, 40) &&
      (q.goal.count === undefined || isWhole(q.goal.count, 1, 100)) &&
      (q.rewards === undefined || (isObject(q.rewards) && isWhole(q.rewards.xp ?? 0, 0, 1000))),
  );
  return ok ? quests : null;
}

/** Downloaded badges if usable: the same badges as built in (text and rules may change). */
export function cleanAchievements(list, bundled) {
  if (!Array.isArray(list) || !Array.isArray(bundled)) return null;
  if (!sameIds(idsOf(list), idsOf(bundled))) return null;
  const ok = list.every(
    (a) => isObject(a) && isText(a.name, 60) && isObject(a.rule) && isText(a.rule.type, 40),
  );
  return ok ? list : null;
}

/**
 * A downloaded document (key → data) if the phone can use it, else null. Only what the app shows
 * is kept: worlds, quests and badges (skill names and avatars are for the server and the editor).
 */
export function cleanDocument(key, data, bundled) {
  if (typeof key !== 'string') return null;
  if (key.startsWith('world:')) return cleanWorld(data, bundled);
  if (key.startsWith('quests:')) return cleanQuests(data, bundled);
  if (key === 'achievements') return cleanAchievements(data, bundled);
  return null;
}

/**
 * The saved content after a download: `{ release, lessons, documents }`, or null if the answer
 * isn't usable. Anything that fails its check is skipped (the phone keeps the version it has). An
 * answer from a server behind the phone (its history was reset) holds everything, so it replaces
 * what is saved. `bundled` is `{ lesson(id), document(key) }`: the built-in versions.
 */
export function applyUpdate(saved, answer, bundled) {
  if (!isObject(answer) || !Number.isInteger(answer.release) || answer.release < 0) return null;
  if (!Array.isArray(answer.lessons)) return null;
  const reset = answer.release < saved.release;
  const lessons = reset ? {} : { ...saved.lessons };
  const documents = reset ? {} : { ...(saved.documents ?? {}) };
  for (const lesson of answer.lessons) {
    const clean = cleanLesson(lesson, bundled.lesson(lesson?.id));
    if (clean) lessons[clean.id] = clean;
  }
  if (isObject(answer.documents)) {
    for (const [key, data] of Object.entries(answer.documents)) {
      const clean = cleanDocument(key, data, bundled.document(key));
      if (clean) documents[key] = clean;
    }
  }
  return { release: answer.release, lessons, documents };
}

/**
 * The saved content when the app starts: a newer app build has its own, newer content built in,
 * so what was saved from an older release is dropped.
 */
export function startingState(saved, bundledRelease) {
  if (!saved || !Number.isInteger(saved.release) || saved.release < bundledRelease) {
    return { release: bundledRelease, lessons: {}, documents: {} };
  }
  return {
    release: saved.release,
    lessons: isObject(saved.lessons) ? saved.lessons : {},
    documents: isObject(saved.documents) ? saved.documents : {},
  };
}

/** How long after the last check coming back to the app checks again. */
export const CHECK_AGAIN_MS = 10 * 60 * 1000;

/** True if it is time to ask the server again. */
export const isDue = (checkedAt, now = Date.now()) => now - (checkedAt || 0) >= CHECK_AGAIN_MS;
