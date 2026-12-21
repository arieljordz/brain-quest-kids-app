'use strict';
/**
 * Publishing and rolling back question releases (Phases 6.7a–6.7b), used by the question editor
 * and by `npm run content`. A release holds only the lessons that differ from what is published.
 */
const ContentRelease = require('../models/ContentRelease');
const {
  changedEntries,
  latestVersion,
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
 * Publishes the lessons in `wanted` (lessonId → lesson) that differ from the published ones.
 * Returns `{ version, entries, published }`; version is null when nothing changed.
 */
async function publishLessons(wanted, { note = '', dryRun = false } = {}) {
  const releases = await loadReleases();
  const published = publishedLessons(releases);
  const entries = changedEntries(published, wanted);
  const version = latestVersion(releases) + 1;
  if (!entries.length) return { version: null, entries, published, current: version - 1 };
  if (!dryRun) {
    await saveRelease({
      version,
      source: releases.length ? 'publish' : 'import',
      note: String(note).slice(0, 200),
      lessons: entries,
    });
  }
  return { version, entries, published, current: version - 1 };
}

/** A new release that brings every lesson back to how it was in release `target`. */
async function rollbackTo(target, { note } = {}) {
  const releases = await loadReleases();
  const current = latestVersion(releases);
  if (!releases.some((r) => r.version === target))
    throw new Error(`There is no release ${target}.`);
  if (target === current) throw new Error(`Release ${target} is already the newest.`);
  const published = publishedLessons(releases);
  const wanted = new Map(
    [...publishedLessons(releases, { upTo: target })].map(([id, e]) => [id, e.lesson]),
  );
  const entries = changedEntries(published, wanted);
  if (!entries.length) return { version: null, entries, published };
  const version = current + 1;
  await saveRelease({
    version,
    source: 'rollback',
    note: String(note ?? `Back to release ${target}`).slice(0, 200),
    lessons: entries,
  });
  return { version, entries, published };
}

module.exports = { loadReleases, describeChange, publishLessons, rollbackTo };
