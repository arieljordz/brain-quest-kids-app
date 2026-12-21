'use strict';

/**
 * Question releases (Phase 6.7a). The lessons live in MongoDB Atlas as a history of releases:
 * release 1 holds every lesson, and each later release holds only the lessons it changed (a roll
 * back is a release too). A lesson's published version is the one in the newest release that has
 * it. Plain functions, used by the API (to serve and check lessons) and its scripts.
 *
 * A release: `{ version, lessons: [{ lessonId, worldId, format, lesson }] }`.
 */

/**
 * The question format this code understands. A later phase that changes how lessons are written
 * (e.g. question pools) raises it, and phones on an older app keep getting lessons they can show.
 */
const CONTENT_FORMAT = 1;

/** A lesson's format: `lesson.format`, or 1 for lessons written before formats existed. */
const formatOf = (lesson) =>
  Number.isInteger(lesson?.format) && lesson.format > 0 ? lesson.format : 1;

/**
 * The published lessons: lessonId → `{ lesson, worldId, format, version }`, taken from releases
 * up to `upTo`, keeping for each lesson the newest version whose format is at most `format`.
 */
function publishedLessons(releases, { format = Infinity, upTo = Infinity } = {}) {
  const lessons = new Map();
  for (const release of sortReleases(releases)) {
    if (release.version > upTo) break;
    for (const entry of release.lessons ?? []) {
      if (entry.format > format) continue;
      lessons.set(entry.lessonId, {
        lesson: entry.lesson,
        worldId: entry.worldId,
        format: entry.format,
        version: release.version,
      });
    }
  }
  return lessons;
}

/** The newest release number, or 0 when there is none. */
const latestVersion = (releases) => releases.reduce((max, r) => Math.max(max, r.version), 0);

/**
 * What a phone needs to catch up: `{ release, lessons }`, with the lessons changed after release
 * `since` in a format the phone understands. A phone ahead of the server (the history was reset)
 * gets every lesson.
 */
function updateFor(releases, { since = 0, format = CONTENT_FORMAT } = {}) {
  const release = latestVersion(releases);
  const from = since > release ? 0 : since;
  const current = publishedLessons(releases, { format });
  const lessons = [];
  for (const [, entry] of current) {
    if (entry.version > from) lessons.push(entry.lesson);
  }
  lessons.sort((a, b) => a.id.localeCompare(b.id));
  return { release, lessons };
}

/**
 * Every activity list a lesson has had in any release, as "a01|a02|..." keys, so a result from a
 * phone with an older version of the lesson can still be checked.
 */
function activityListsByLesson(releases) {
  const lists = new Map();
  for (const release of releases) {
    for (const entry of release.lessons ?? []) {
      const key = (entry.lesson?.activities ?? []).map((a) => a.id).join('|');
      if (!lists.has(entry.lessonId)) lists.set(entry.lessonId, new Set());
      lists.get(entry.lessonId).add(key);
    }
  }
  return lists;
}

/** JSON with object keys sorted, so two lessons with the same content compare equal. */
function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

const sameLesson = (a, b) => canonicalJson(a) === canonicalJson(b);

/**
 * The lessons in `wanted` (lessonId → lesson) that differ from the published ones, as release
 * entries. Used to publish changed files and to roll back.
 */
function changedEntries(published, wanted) {
  const entries = [];
  for (const [lessonId, lesson] of wanted) {
    const now = published.get(lessonId);
    if (now && sameLesson(now.lesson, lesson)) continue;
    entries.push({ lessonId, worldId: lesson.worldId, format: formatOf(lesson), lesson });
  }
  return entries.sort((a, b) => a.lessonId.localeCompare(b.lessonId));
}

const sortReleases = (releases) => [...releases].sort((a, b) => a.version - b.version);

module.exports = {
  CONTENT_FORMAT,
  formatOf,
  publishedLessons,
  latestVersion,
  updateFor,
  activityListsByLesson,
  canonicalJson,
  sameLesson,
  changedEntries,
};
