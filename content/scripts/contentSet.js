'use strict';
/**
 * A content folder as data (Phase 6.7c): `{ manifest, lessons, documents }`, with lessons
 * (lessonId → lesson) and documents (key → data, keys as in shared/content.js):
 *
 *   achievements   global/achievements.json      world:<id>    packs/<id>/world.json
 *   skills         global/skills.json            quests:<id>   packs/<id>/quests.json
 *   avatars        global/avatars.json           lessons       packs/<id>/lessons/<lessonId>.json
 *
 * The content itself lives in MongoDB Atlas; these files are a downloaded copy that git ignores
 * (only manifest.json, the schemas, the scripts, word-rules.json and sample/ are in git). Used by
 * the build download, `npm run content` and the API. No packages needed (it also runs on Expo's
 * build servers).
 */
const fs = require('node:fs');
const path = require('node:path');
const { allLessonIds } = require('../../shared/paths');

const GLOBAL_DOCUMENTS = ['achievements', 'skills', 'avatars'];

/** The file a document key lives in, relative to the content folder. */
function documentFile(key) {
  if (GLOBAL_DOCUMENTS.includes(key)) return path.join('global', `${key}.json`);
  const [kind, worldId] = key.split(':');
  if (!/^[a-z][a-z0-9-]*$/.test(worldId ?? '')) return null;
  if (kind === 'world') return path.join('packs', worldId, 'world.json');
  if (kind === 'quests') return path.join('packs', worldId, 'quests.json');
  return null;
}

const lessonFile = (lessonId) =>
  path.join('packs', lessonId.split('.')[0], 'lessons', `${lessonId}.json`);

const readJsonIfThere = (file) =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : undefined;

/** Everything in a content folder; missing files are simply left out. */
function readContentSet(dir) {
  const manifest = readJsonIfThere(path.join(dir, 'manifest.json')) ?? { worlds: [] };
  const documents = new Map();
  const lessons = new Map();
  const keys = [
    ...GLOBAL_DOCUMENTS,
    ...manifest.worlds.flatMap((w) => [`world:${w}`, `quests:${w}`]),
  ];
  for (const key of keys) {
    const data = readJsonIfThere(path.join(dir, documentFile(key)));
    if (data !== undefined) documents.set(key, data);
  }
  for (const worldId of manifest.worlds) {
    const world = documents.get(`world:${worldId}`);
    if (!world) continue;
    for (const id of allLessonIds(world)) {
      const lesson = readJsonIfThere(path.join(dir, lessonFile(id)));
      if (lesson !== undefined) lessons.set(id, lesson);
    }
  }
  return { manifest, lessons, documents };
}

/**
 * Writes lessons and documents into a content folder, only files whose content differs. Returns
 * the relative paths written.
 */
function writeContentSet(dir, { lessons = new Map(), documents = new Map() }) {
  const written = [];
  const write = (rel, data) => {
    if (!rel) return;
    const file = path.join(dir, rel);
    const text = `${JSON.stringify(data, null, 2)}\n`;
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    written.push(rel.split(path.sep).join('/'));
  };
  for (const [key, data] of documents) write(documentFile(key), data);
  for (const [id, lesson] of lessons) write(lessonFile(id), lesson);
  return written;
}

/** Writes release.json, the release a content folder matches. */
function writeReleaseFile(dir, release) {
  fs.writeFileSync(path.join(dir, 'release.json'), `${JSON.stringify({ release }, null, 2)}\n`);
}

module.exports = {
  GLOBAL_DOCUMENTS,
  documentFile,
  lessonFile,
  readContentSet,
  writeContentSet,
  writeReleaseFile,
};
