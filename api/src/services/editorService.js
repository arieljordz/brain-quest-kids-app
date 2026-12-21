'use strict';
/**
 * The content editor (Phases 6.7b, 6.7d): drafts of changed lessons, worlds, quest lists, badges
 * and skill names, the checks, publishing and the release history. Drafts live in Atlas
 * (models/ContentDraft for lessons, models/DocumentDraft for the rest) and phones never see them;
 * publishing turns all drafts into one release. Lessons and questions keep their place: a lesson
 * always has the same number of questions, and a replaced question gets a new ID.
 */
const ContentDraft = require('../models/ContentDraft');
const DocumentDraft = require('../models/DocumentDraft');
const content = require('../config/content');
const { worldPaths } = require('../../../shared/paths');
const { latestVersion, sameLesson } = require('../../../shared/content');
const { documentFile } = require('../../../content/scripts/contentSet');
const { loadReleases, describeChange, publishContent, rollbackTo } = require('./releaseService');
const { checkContent } = require('./contentCheck');
const { describeDocumentChange, isEditableKey } = require('./editorDocuments');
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

/** True for a world, quest list, badge list or skill list the editor has a page for. */
const knownDocument = (key) =>
  isEditableKey(key) && contentService.snapshot().set.documents.has(key);

const loadDrafts = async () =>
  new Map((await ContentDraft.find().lean()).map((d) => [d.lessonId, d]));
const loadDocumentDrafts = async () =>
  new Map((await DocumentDraft.find().lean()).map((d) => [d.key, d]));

/** Everything as it would be published: the published set, every draft on top. */
async function draftSet(set, lessons, lessonDrafts) {
  const docDrafts = await loadDocumentDrafts();
  const documents = new Map(set.documents);
  for (const [key, d] of docDrafts) if (documents.has(key)) documents.set(key, d.data);
  return { set: { ...set, lessons: withDrafts(lessons, lessonDrafts), documents }, docDrafts };
}

/** Checks everything as it would be published with these lessons (and the document drafts). */
async function checkLessons(set, lessons) {
  const docDrafts = await loadDocumentDrafts();
  const documents = new Map(set.documents);
  for (const [key, d] of docDrafts) if (documents.has(key)) documents.set(key, d.data);
  return checkContent({ ...set, lessons, documents });
}

/** Every lesson as phones would get it after publishing: the published ones, drafts on top. */
function withDrafts(lessons, drafts) {
  const all = new Map([...lessons].map(([id, l]) => [id, l.lesson]));
  for (const [id, d] of drafts) if (all.has(id)) all.set(id, d.lesson);
  return all;
}

/** Worlds, their paths and lessons, for the editor's first page. */
async function overview() {
  const [{ lessons, release }, drafts, docDrafts] = await Promise.all([
    currentLessons(),
    loadDrafts(),
    loadDocumentDrafts(),
  ]);
  const { set } = contentService.snapshot();
  const worlds = content.listWorlds().map((w) => {
    const world = set.documents.get(`world:${w.id}`);
    return {
      id: w.id,
      name: w.name,
      worldDraft: docDrafts.has(`world:${w.id}`),
      quests: w.quests.length,
      questsDraft: docDrafts.has(`quests:${w.id}`),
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
  return {
    release,
    worlds,
    drafts: drafts.size + docDrafts.size,
    badges: { count: content.listAchievements().length, draft: docDrafts.has('achievements') },
    skills: {
      count: set.documents.get('skills')?.length ?? 0,
      draft: docDrafts.has('skills'),
    },
  };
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
  const { errors, warnings } = await checkLessons(set, all);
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
  const docDrafts = await loadDocumentDrafts();
  const { errors, warnings } =
    drafts.size || docDrafts.size
      ? await checkLessons(set, withDrafts(lessons, drafts))
      : { errors: [], warnings: [] };
  const { versions } = contentService.snapshot();
  const documentRows = [...docDrafts.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((d) => ({
      key: d.key,
      title: documentTitle(d.key),
      change: describeDocumentChange(d.key, d.data, set.documents.get(d.key)),
      stale: d.base < (versions.get(d.key) ?? 0),
      updatedAt: d.updatedAt,
    }));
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
  return { release, drafts: [...documentRows, ...list], errors, warnings };
}

/**
 * Publishes every draft as one release, if the checks pass. Returns `{ version, lessons }` or
 * `{ errors }`.
 */
async function publishDrafts(note) {
  const [{ lessons, set }, drafts] = await Promise.all([currentLessons(), loadDrafts()]);
  const { set: wanted, docDrafts } = await draftSet(set, lessons, drafts);
  if (!drafts.size && !docDrafts.size)
    return { errors: [{ lessonId: null, where: '', message: 'There are no drafts to publish.' }] };
  const { errors } = checkContent(wanted);
  if (errors.length) return { errors };
  const result = await publishContent(
    {
      lessons: new Map([...drafts].map(([id, d]) => [id, d.lesson])),
      documents: new Map([...docDrafts].map(([key, d]) => [key, d.data])),
    },
    { note },
  );
  await Promise.all([
    ContentDraft.deleteMany({ lessonId: { $in: [...drafts.keys()] } }),
    DocumentDraft.deleteMany({ key: { $in: [...docDrafts.keys()] } }),
  ]);
  await contentService.ensureFresh({ force: true });
  return {
    version: result.version,
    lessons: [...result.entries.map((e) => e.lessonId), ...result.documents.map((d) => d.key)],
  };
}

// ---------- worlds, quest lists, badges and skill names (Phase 6.7d) ----------

/** The page title of a document. */
function documentTitle(key) {
  const [kind, worldId] = key.split(':');
  const world = worldId ? (content.getWorld(worldId)?.name ?? worldId) : '';
  return { world: world, quests: `${world} quests`, achievements: 'Badges', skills: 'Skill names' }[
    kind
  ];
}

/** A document as the editor shows it: the draft if there is one, and what is published. */
async function documentView(key) {
  await contentService.ensureFresh({ force: true });
  const { version, set, versions } = contentService.snapshot();
  const draft = await DocumentDraft.findOne({ key }).lean();
  const publishedIn = versions.get(key) ?? 0;
  return {
    key,
    title: documentTitle(key),
    release: version,
    published: set.documents.get(key),
    data: draft?.data ?? set.documents.get(key),
    draft: !!draft,
    stale: !!draft && draft.base < publishedIn,
  };
}

/** The checks over everything with `key` replaced by `data`; problems in that document's file. */
async function checkDocumentWith(key, data) {
  const [{ lessons, set }, drafts] = await Promise.all([currentLessons(), loadDrafts()]);
  const { set: wanted } = await draftSet(set, lessons, drafts);
  wanted.documents.set(key, data);
  const { errors, warnings } = checkContent(wanted);
  const file = documentFile(key).split('\\').join('/');
  const mine = (p) => p.file === file;
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

/**
 * Changes a document and checks it; if it passes (and not `dryRun`), saves it as a draft, or
 * deletes the draft when it is back to what is published. `change(data)` returns the new data;
 * `refuse()`, called after `change`, can stop the save (the form found problems). Returns
 * `{ data, errors, warnings, saved }`.
 */
async function saveDocumentDraft(key, change, { dryRun = false, refuse = () => false } = {}) {
  const view = await documentView(key);
  const draft = await DocumentDraft.findOne({ key }).lean();
  const data = change(structuredClone(view.data));
  const checks = await checkDocumentWith(key, data);
  if (dryRun || refuse() || checks.errors.length) return { data, ...checks, saved: false };
  if (sameLesson(data, view.published)) {
    await DocumentDraft.deleteOne({ key });
  } else {
    const base = draft ? draft.base : (contentService.snapshot().versions.get(key) ?? 0);
    await DocumentDraft.updateOne({ key }, { $set: { data, base } }, { upsert: true });
  }
  return { data, ...checks, saved: true };
}

const discardDocumentDraft = (key) => DocumentDraft.deleteOne({ key });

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
  knownDocument,
  documentTitle,
  documentView,
  checkDocumentWith,
  saveDocumentDraft,
  discardDocumentDraft,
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
