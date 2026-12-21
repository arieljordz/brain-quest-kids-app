'use strict';
/**
 * The published questions (Phase 6.7a, SRS §7.6). Releases live in Atlas (models/ContentRelease);
 * this keeps them in memory and reloads when a newer release appears, checking at most every 30
 * seconds, since releases are published by a script straight to the database. With no release
 * yet (a new database, tests), everything falls back to the lessons in content/.
 */
const {
  CONTENT_FORMAT,
  activityListsByLesson,
  latestVersion,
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
  return {
    releases: [],
    version: 0,
    publishedAt: null,
    lessons: new Map(), // newest version of each lesson, any format
    activityLists: new Map(),
    prompts: new Map(),
  };
}

function buildState(releases) {
  const lessons = publishedLessons(releases);
  const prompts = new Map();
  for (const { lesson } of lessons.values()) {
    for (const a of lesson.activities ?? []) prompts.set(a.id, a.prompt?.text ?? '');
  }
  const newest = releases.reduce((a, b) => (b.version > (a?.version ?? 0) ? b : a), null);
  return {
    releases,
    version: latestVersion(releases),
    publishedAt: newest?.createdAt ?? null,
    lessons,
    activityLists: activityListsByLesson(releases),
    prompts,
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
        logger.info('content.loaded', { release: state.version, lessons: state.lessons.size });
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

/** The lesson's published title, or the one in content/. */
function lessonTitle(lessonId) {
  return state.lessons.get(lessonId)?.lesson.title ?? content.getLesson(lessonId)?.title;
}

/** An activity's prompt in its newest published version, or the one in content/. */
function activityPrompt(activityId) {
  return state.prompts.get(activityId) ?? content.activityPrompt(activityId);
}

/** For the dashboard: the release on phones and what it holds. */
function summary() {
  let questions = 0;
  for (const { lesson } of state.lessons.values()) questions += lesson.activities?.length ?? 0;
  return {
    release: state.version,
    publishedAt: state.publishedAt ? new Date(state.publishedAt).toISOString() : null,
    worlds: new Set([...state.lessons.values()].map((l) => l.worldId)).size,
    lessons: state.lessons.size,
    questions,
  };
}

module.exports = {
  ensureFresh,
  resetContentCache,
  getUpdate,
  acceptsActivities,
  lessonTitle,
  activityPrompt,
  summary,
};
