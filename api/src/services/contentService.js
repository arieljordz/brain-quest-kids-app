'use strict';
/**
 * The published content (Phases 6.7a–6.7c, SRS §7.6). Releases live in Atlas
 * (models/ContentRelease); this keeps them in memory and reloads when a newer release appears,
 * checking at most every 30 seconds, since releases are also published by a script straight to the
 * database. It hands the result to config/content, which every check and page reads. Anything not
 * published yet (a new database, tests) comes from the content folder.
 */
const {
  CONTENT_FORMAT,
  activityListsByLesson,
  latestVersion,
  publishedDocuments,
  publishedLessons,
  updateFor,
} = require('../../../shared/content');
const ContentRelease = require('../models/ContentRelease');
const content = require('../config/content');
const logger = require('../utils/logger');

const CHECK_EVERY_MS = 30 * 1000;

let state = emptyState();
let checkedAt = 0;
let checking = null;

function emptyState() {
  return buildState([]);
}

/**
 * The content as published: the folder's content with every published lesson and document on
 * top (in production the folder holds nothing but manifest.json). `versions` says which release
 * each lesson and document comes from (0: the folder).
 */
function buildState(releases) {
  const lessons = new Map(content.diskSet.lessons);
  const documents = new Map(content.diskSet.documents);
  const versions = new Map();
  for (const [id, e] of publishedLessons(releases)) {
    lessons.set(id, e.lesson);
    versions.set(id, e.version);
  }
  for (const [key, e] of publishedDocuments(releases)) {
    documents.set(key, e.data);
    versions.set(key, e.version);
  }
  const set = { manifest: content.diskSet.manifest, lessons, documents };
  content.useContentSet(set);
  const newest = releases.reduce((a, b) => (b.version > (a?.version ?? 0) ? b : a), null);
  return {
    releases,
    version: latestVersion(releases),
    publishedAt: newest?.createdAt ?? null,
    set,
    versions,
    activityLists: activityListsByLesson(releases),
  };
}

/** Reloads the releases if a newer one exists. Cheap: one small query, at most every 30 s. */
async function ensureFresh({ force = false } = {}) {
  if (!force && Date.now() - checkedAt < CHECK_EVERY_MS) return;
  if (checking) return checking;
  checking = (async () => {
    try {
      const newest = await ContentRelease.findOne().sort({ version: -1 }).select('version').lean();
      const version = newest?.version ?? 0;
      if (version !== state.version) {
        const releases = await ContentRelease.find().sort({ version: 1 }).lean();
        state = buildState(releases);
        logger.info('content.loaded', {
          release: state.version,
          lessons: state.set.lessons.size,
          documents: state.set.documents.size,
        });
      }
      checkedAt = Date.now();
    } catch (err) {
      // Keep what is loaded; the next request tries again.
      logger.warn('content.load_failed', { message: err.message });
    } finally {
      checking = null;
    }
  })();
  return checking;
}

/** For tests: forget what is loaded. */
function resetContentCache() {
  state = emptyState();
  checkedAt = 0;
}

/**
 * Everything as published now: `{ releases, version, set, versions }` (set: `{ manifest, lessons,
 * documents }`). For the question editor; call ensureFresh first.
 */
const snapshot = () => state;

/** GET /content: the lessons changed after `since`, in formats up to `format`. */
async function getUpdate({ since, format = CONTENT_FORMAT }) {
  await ensureFresh();
  return updateFor(state.releases, { since, format });
}

/**
 * True if `activityIds` is the activity list of the lesson in content/ or in any published
 * release, so results from phones with an older version still count.
 */
function acceptsActivities(lessonId, activityIds) {
  const key = activityIds.join('|');
  if (state.activityLists.get(lessonId)?.has(key)) return true;
  return (content.getLesson(lessonId)?.activityIds ?? []).join('|') === key;
}

/** The lesson's published title. */
const lessonTitle = (lessonId) => content.getLesson(lessonId)?.title;

/** An activity's prompt in its newest published version. */
const activityPrompt = (activityId) => content.activityPrompt(activityId);

/** For the dashboard: the release on phones and what it holds. */
function summary() {
  const worlds = content.listWorlds();
  let lessons = 0;
  let questions = 0;
  for (const w of worlds) {
    for (const id of w.lessonIds) {
      const lesson = content.getLesson(id);
      if (!lesson) continue;
      lessons += 1;
      questions += lesson.activityIds.length;
    }
  }
  return {
    release: state.version,
    publishedAt: state.publishedAt ? new Date(state.publishedAt).toISOString() : null,
    worlds: worlds.length,
    lessons,
    questions,
    quests: worlds.reduce((n, w) => n + w.quests.length, 0),
    badges: content.listAchievements().length,
  };
}

module.exports = {
  ensureFresh,
  resetContentCache,
  snapshot,
  getUpdate,
  acceptsActivities,
  lessonTitle,
  activityPrompt,
  summary,
};
