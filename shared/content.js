'use strict';

/**
 * Question releases (Phase 6.7a). The lessons live in MongoDB Atlas as a history of releases:
 * release 1 holds every lesson, and each later release holds only the lessons it changed (a roll
 * back is a release too). A lesson's published version is the one in the newest release that has
 * it. Plain functions, used by the API (to serve and check lessons) and its scripts.
 *
 * Since Phase 6.7c releases also hold the rest of the content as "documents": each world, each
 * world's quests, and the badge, skill and avatar lists, keyed "world:<id>", "quests:<worldId>",
 * "achievements", "skills" and "avatars". A document's published version works like a lesson's.
 *
 * A release: `{ version, lessons: [{ lessonId, worldId, format, lesson }],
 *   documents: [{ key, format, data }] }`.
 */

/**
 * The content format this code understands. Format 1 is lessons only (Phase 6.7a); format 2 adds
 * the documents (6.7c). Phones send theirs and get only what they can use, so an older app keeps
 * getting lessons and never a world or quest list it can't read. A later change to how lessons
 * are written (e.g. question pools) raises it again.
 */
const CONTENT_FORMAT = 2;

/** The format documents were added in. */
const DOCUMENT_FORMAT = 2;

/** The key of every document kind, and what it holds. */
const DOCUMENT_KEYS = {
  achievements: 'achievements',
  skills: 'skills',
  avatars: 'avatars',
  world: (worldId) => `world:${worldId}`,
  quests: (worldId) => `quests:${worldId}`,
};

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

/**
 * The published documents: key → `{ data, format, version }`, like publishedLessons.
 */
function publishedDocuments(releases, { format = Infinity, upTo = Infinity } = {}) {
  const documents = new Map();
  for (const release of sortReleases(releases)) {
    if (release.version > upTo) break;
    for (const entry of release.documents ?? []) {
      if (entry.format > format) continue;
      documents.set(entry.key, { data: entry.data, format: entry.format, version: release.version });
    }
  }
  return documents;
}

/** The newest release number, or 0 when there is none. */
const latestVersion = (releases) => releases.reduce((max, r) => Math.max(max, r.version), 0);

/**
 * What a phone needs to catch up: `{ release, lessons }`, with the lessons changed after release
 * `since` in a format the phone understands, and for format 2 and up `documents` too: an object,
 * key → data. A phone ahead of the server (the history was reset) gets everything.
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
  if (format < DOCUMENT_FORMAT) return { release, lessons };
  const documents = {};
  const docs = [...publishedDocuments(releases, { format })].sort(([a], [b]) => a.localeCompare(b));
  for (const [key, entry] of docs) if (entry.version > from) documents[key] = entry.data;
  return { release, lessons, documents };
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

/** The documents in `wanted` (key → data) that differ from the published ones, as entries. */
function changedDocuments(published, wanted) {
  const entries = [];
  for (const [key, data] of wanted) {
    const now = published.get(key);
    if (now && sameLesson(now.data, data)) continue;
    entries.push({ key, format: DOCUMENT_FORMAT, data });
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

const sortReleases = (releases) => [...releases].sort((a, b) => a.version - b.version);

module.exports = {
  CONTENT_FORMAT,
  DOCUMENT_FORMAT,
  DOCUMENT_KEYS,
  formatOf,
  publishedLessons,
  publishedDocuments,
  changedDocuments,
  latestVersion,
  updateFor,
  activityListsByLesson,
  canonicalJson,
  sameLesson,
  changedEntries,
};
