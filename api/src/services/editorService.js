'use strict';
/**
 * The question editor (Phase 6.7b): drafts of changed lessons, the checks, publishing and the
 * release history. Drafts live in Atlas (models/ContentDraft) and phones never see them;
 * publishing turns all drafts into one release. Lessons and questions keep their place: a lesson
 * always has the same number of questions, and a replaced question gets a new ID.
 */
const ContentDraft = require('../models/ContentDraft');
const content = require('../config/content');
const { worldPaths } = require('../../../shared/paths');
const { latestVersion, sameLesson } = require('../../../shared/content');
const { loadReleases, describeChange, publishLessons, rollbackTo } = require('./releaseService');
const { checkContent } = require('./contentCheck');
const contentService = require('./contentService');

/** True for a lesson on a world map (the only lessons the editor knows). */
const knownLesson = (lessonId) => typeof lessonId === 'string' && !!content.getLesson(lessonId);

/**
 * The published lessons (lessonId → { version, lesson }; version 0: not published, from the
 * content folder), the releases and the whole published content set.
 */
async function currentLessons() {
  await contentService.ensureFresh({ force: true });
  const { releases, version, set, versions } = contentService.snapshot();
  const lessons = new Map();
  for (const world of content.listWorlds()) {
    for (const id of world.lessonIds) {
      const lesson = set.lessons.get(id);
      if (lesson) lessons.set(id, { version: versions.get(id) ?? 0, lesson });
    }
  }
  return { releases, lessons, release: version, set };
}

/** Checks everything as it would be published with these lessons. */
const checkLessons = (set, lessons) => checkContent({ ...set, lessons });

const loadDrafts = async () =>
  new Map((await ContentDraft.find().lean()).map((d) => [d.lessonId, d]));

/** Every lesson as phones would get it after publishing: the published ones, drafts on top. */
function withDrafts(lessons, drafts) {
  const all = new Map([...lessons].map(([id, l]) => [id, l.lesson]));
  for (const [id, d] of drafts) if (all.has(id)) all.set(id, d.lesson);
  return all;
}

/** Worlds, their paths and lessons, for the editor's first page. */
async function overview() {
  const [{ lessons, release }, drafts] = await Promise.all([currentLessons(), loadDrafts()]);
  const { set } = contentService.snapshot();
  const worlds = content.listWorlds().map((w) => {
    const world = set.documents.get(`world:${w.id}`);
    return {
      id: w.id,
      name: w.name,
      paths: worldPaths(world).map((p) => ({
        name: p.name,
        lessons: p.lessons.map(({ id }) => ({
          id,
          title: (drafts.get(id)?.lesson ?? lessons.get(id)?.lesson)?.title ?? id,
          draft: drafts.has(id),
        })),
      })),
    };
  });
  return { release, worlds, drafts: drafts.size };
}

/** A lesson as the editor shows it: the draft if there is one, and what is published. */
async function lessonView(lessonId) {
  const [{ lessons, release }, draft] = await Promise.all([
    currentLessons(),
    ContentDraft.findOne({ lessonId }).lean(),
  ]);
  const published = lessons.get(lessonId);
  return {
    release,
    published: published.lesson,
    publishedIn: published.version,
    lesson: draft?.lesson ?? published.lesson,
    draft: !!draft,
    stale: !!draft && draft.base < published.version,
    worldName: content.getWorld(lessonId.split('.')[0])?.name ?? '',
  };
}

/**
 * Every activity ID this lesson has ever had (content/, every release, the draft), so a new
 * question never reuses an old ID and the dashboard's numbers stay clean.
 */
async function usedActivityIds(lessonId, releases, draft) {
  const ids = new Set();
  content.diskSet.lessons.get(lessonId)?.activities.forEach((a) => ids.add(a.id));
  contentService
    .snapshot()
    .set.lessons.get(lessonId)
    ?.activities.forEach((a) => ids.add(a.id));
  for (const r of releases) {
    for (const e of r.lessons)
      if (e.lessonId === lessonId) e.lesson.activities.forEach((a) => ids.add(a.id));
  }
  draft?.lesson.activities.forEach((a) => ids.add(a.id));
  return ids;
}

function nextActivityId(lessonId, used) {
  for (let n = 1; n <= 99; n += 1) {
    const id = `${lessonId}.a${String(n).padStart(2, '0')}`;
    if (!used.has(id)) return id;
  }
  throw new Error('This lesson has used every question number (a01–a99).');
}

/** Checks the whole content with `lessonId` replaced by `lesson`; problems for that lesson. */
async function checkWith(lessonId, lesson) {
  const [{ lessons, set }, drafts] = await Promise.all([currentLessons(), loadDrafts()]);
  const all = withDrafts(lessons, drafts);
  all.set(lessonId, lesson);
  const { errors, warnings } = checkLessons(set, all);
  const mine = (p) => p.lessonId === lessonId;
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

/**
 * Changes a lesson and checks it; if it passes (and not `dryRun`), saves it as a draft, or
 * deletes the draft when the lesson is back to what is published. `change(lesson, ctx)` returns
 * the new lesson; ctx has `newActivityId(replacing)`. `refuse()`, called after `change`, can
 * stop the save (the form found problems). Returns `{ lesson, errors, warnings, saved }`;
 * nothing is saved while there are errors.
 */
async function saveDraft(lessonId, change, { dryRun = false, refuse = () => false } = {}) {
  const [{ releases, lessons }, draft] = await Promise.all([
    currentLessons(),
    ContentDraft.findOne({ lessonId }).lean(),
  ]);
  const published = lessons.get(lessonId);
  const before = draft?.lesson ?? published.lesson;
  const used = await usedActivityIds(lessonId, releases, draft);
  const everPublished = await usedActivityIds(lessonId, releases, null);
  const lesson = change(structuredClone(before), {
    // A question that was never published keeps its draft ID when replaced again.
    newActivityId: (replacing) =>
      replacing && !everPublished.has(replacing) ? replacing : nextActivityId(lessonId, used),
  });
  const checks = await checkWith(lessonId, lesson);
  if (dryRun || refuse() || checks.errors.length) return { lesson, ...checks, saved: false };
  if (sameLesson(lesson, published.lesson)) {
    await ContentDraft.deleteOne({ lessonId });
  } else {
    await ContentDraft.updateOne(
      { lessonId },
      {
        $set: { worldId: lesson.worldId, lesson, base: draft ? draft.base : published.version },
      },
      { upsert: true },
    );
  }
  return { lesson, ...checks, saved: true };
}

const discardDraft = (lessonId) => ContentDraft.deleteOne({ lessonId });

/** Every draft with what it changes, and the checks over everything as it would be published. */
async function review() {
  const [{ lessons, release, set }, drafts] = await Promise.all([currentLessons(), loadDrafts()]);
  const { errors, warnings } = drafts.size
    ? checkLessons(set, withDrafts(lessons, drafts))
    : { errors: [], warnings: [] };
  const list = [...drafts.values()]
    .sort((a, b) => a.lessonId.localeCompare(b.lessonId))
    .map((d) => {
      const published = lessons.get(d.lessonId);
      return {
        lessonId: d.lessonId,
        title: d.lesson.title,
        change: describeChange(d.lessonId, d.lesson, published?.lesson),
        stale: d.base < (published?.version ?? 0),
        updatedAt: d.updatedAt,
      };
    });
  return { release, drafts: list, errors, warnings };
}

/**
 * Publishes every draft as one release, if the checks pass. Returns `{ version, lessons }` or
 * `{ errors }`.
 */
async function publishDrafts(note) {
  const [{ lessons, set }, drafts] = await Promise.all([currentLessons(), loadDrafts()]);
  if (!drafts.size)
    return { errors: [{ lessonId: null, where: '', message: 'There are no drafts to publish.' }] };
  const { errors } = checkLessons(set, withDrafts(lessons, drafts));
  if (errors.length) return { errors };
  const wanted = new Map([...drafts].map(([id, d]) => [id, d.lesson]));
  const { version, entries } = await publishLessons(wanted, { note });
  await ContentDraft.deleteMany({ lessonId: { $in: [...drafts.keys()] } });
  await contentService.ensureFresh({ force: true });
  return { version, lessons: entries.map((e) => e.lessonId) };
}

/** The releases, newest first, with the lessons each changed. */
async function history() {
  const releases = await loadReleases();
  return {
    release: latestVersion(releases),
    releases: releases
      .map((r) => ({
        version: r.version,
        source: r.source,
        note: r.note,
        createdAt: r.createdAt,
        // A world, quest list or badge list changed in the release shows by its key (6.7c).
        lessons: [...r.lessons.map((e) => e.lessonId), ...(r.documents ?? []).map((d) => d.key)],
      }))
      .reverse(),
  };
}

async function rollback(target) {
  const result = await rollbackTo(target);
  await contentService.ensureFresh({ force: true });
  return {
    version: result.version,
    lessons: [...result.entries.map((e) => e.lessonId), ...result.documents.map((d) => d.key)],
  };
}

module.exports = {
  knownLesson,
  checkWith,
  overview,
  lessonView,
  saveDraft,
  discardDraft,
  review,
  publishDrafts,
  history,
  rollback,
};
