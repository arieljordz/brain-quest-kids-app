'use strict';
/**
 * Publishing and rolling back question releases (Phases 6.7a–6.7b), used by the question editor
 * and by `npm run content`. A release holds only the lessons that differ from what is published.
 */
const ContentRelease = require('../models/ContentRelease');
const {
  changedDocuments,
  changedEntries,
  latestVersion,
  publishedDocuments,
  publishedLessons,
  sameLesson,
} = require('../../../shared/content');

const loadReleases = () => ContentRelease.find().sort({ version: 1 }).lean();

/** "numeria.l03: title, a05, a11 (new)". */
function describeChange(lessonId, lesson, before) {
  if (!before) return `${lessonId} (new)`;
  const was = new Map(before.activities.map((a) => [a.id, a]));
  const parts = [];
  if (lesson.title !== before.title) parts.push('title');
  if (lesson.goal !== before.goal) parts.push('goal');
  for (const a of lesson.activities) {
    if (!was.has(a.id)) parts.push(`${a.id.split('.').pop()} (new)`);
    else if (!sameLesson(was.get(a.id), a)) parts.push(a.id.split('.').pop());
  }
  const now = new Set(lesson.activities.map((a) => a.id));
  for (const id of was.keys()) if (!now.has(id)) parts.push(`${id.split('.').pop()} (removed)`);
  return `${lessonId}: ${parts.join(', ') || 'other fields'}`;
}

/** Saves a release; a clash on the version number means someone else published first. */
async function saveRelease(doc) {
  try {
    return await ContentRelease.create(doc);
  } catch (err) {
    if (err?.code === 11000) {
      throw new Error('Another release was published at the same moment. Try again.', {
        cause: err,
      });
    }
    throw err;
  }
}

/**
 * Publishes what differs from the published content: `wanted` is `{ lessons, documents }`
 * (lessonId → lesson, key → data; either may be left out). Returns `{ version, entries,
 * documents, published, publishedDocuments, current }`; version is null when nothing changed.
 */
async function publishContent(wanted, { note = '', dryRun = false } = {}) {
  const releases = await loadReleases();
  const published = publishedLessons(releases);
  const docsNow = publishedDocuments(releases);
  const entries = changedEntries(published, wanted.lessons ?? new Map());
  const documents = changedDocuments(docsNow, wanted.documents ?? new Map());
  const current = latestVersion(releases);
  const result = { entries, documents, published, publishedDocuments: docsNow, current };
  if (!entries.length && !documents.length) return { ...result, version: null };
  const version = current + 1;
  if (!dryRun) {
    await saveRelease({
      version,
      source: releases.length ? 'publish' : 'import',
      note: String(note).slice(0, 200),
      lessons: entries,
      documents,
    });
  }
  return { ...result, version };
}

/** Publishes changed lessons (lessonId → lesson), as publishContent. */
const publishLessons = (lessons, options) => publishContent({ lessons }, options);

/**
 * A new release that brings every lesson and document back to how it was in release `target`.
 * Something published only after `target` stays as it is (nothing is ever deleted).
 */
async function rollbackTo(target, { note } = {}) {
  const releases = await loadReleases();
  const current = latestVersion(releases);
  if (!releases.some((r) => r.version === target))
    throw new Error(`There is no release ${target}.`);
  if (target === current) throw new Error(`Release ${target} is already the newest.`);
  const published = publishedLessons(releases);
  const docsNow = publishedDocuments(releases);
  const toMap = (m, field) => new Map([...m].map(([id, e]) => [id, e[field]]));
  const entries = changedEntries(
    published,
    toMap(publishedLessons(releases, { upTo: target }), 'lesson'),
  );
  const documents = changedDocuments(
    docsNow,
    toMap(publishedDocuments(releases, { upTo: target }), 'data'),
  );
  const result = { entries, documents, published, publishedDocuments: docsNow };
  if (!entries.length && !documents.length) return { ...result, version: null };
  const version = current + 1;
  await saveRelease({
    version,
    source: 'rollback',
    note: String(note ?? `Back to release ${target}`).slice(0, 200),
    lessons: entries,
    documents,
  });
  return { ...result, version };
}

module.exports = { loadReleases, describeChange, publishContent, publishLessons, rollbackTo };
