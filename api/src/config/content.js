'use strict';
/**
 * Read-only game content the API needs, loaded once from the repo's content/ folder: the worlds,
 * lessons and quests results are re-checked against, the badges, and the names the owner's
 * dashboard shows (SRS §7).
 */
const fs = require('node:fs');
const path = require('node:path');
const { allLessonIds } = require('../../../shared/paths');

const CONTENT_DIR = path.join(__dirname, '..', '..', '..', 'content');
const PACKS_DIR = path.join(CONTENT_DIR, 'packs');

const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), 'utf8'));

/** Every badge, in content order (content/global/achievements.json, GDD §11). */
const ACHIEVEMENTS = readJson(CONTENT_DIR, 'global', 'achievements.json').map((a) => ({
  id: a.id,
  name: a.name,
}));
const ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));

/** World IDs in the order the game lists them (content/manifest.json). */
const WORLD_ORDER = readJson(CONTENT_DIR, 'manifest.json').worlds;

/**
 * Worlds whose lessons aren't open to players yet, so the server takes no results for them.
 * Matches COMING_SOON in app/src/quests/logic.js. Letterwood opened in 4.1. Read on every check, so
 * tests can close a world for a moment.
 */
const WORLDS_NOT_OPEN = new Set();

/**
 * Loads every pack: worlds by id, lessons by id and each activity's prompt (for the owner's
 * dashboard). Exported for tests.
 */
function loadPacks(packsDir = PACKS_DIR) {
  const worlds = new Map();
  const lessons = new Map();
  const prompts = new Map();
  for (const dir of fs.readdirSync(packsDir, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const world = readJson(packsDir, dir.name, 'world.json');
    const questsFile = path.join(packsDir, dir.name, 'quests.json');
    const quests = fs.existsSync(questsFile) ? readJson(questsFile) : [];
    worlds.set(world.id, {
      id: world.id,
      name: world.name,
      version: world.version,
      // Every path's lessons (grades 3–4 came as a second path in 6.3a).
      lessonIds: allLessonIds(world),
      quests,
      get open() {
        return !WORLDS_NOT_OPEN.has(this.id);
      },
    });
    for (const id of allLessonIds(world)) {
      const lesson = readJson(packsDir, dir.name, 'lessons', `${id}.json`);
      lessons.set(id, {
        id,
        worldId: world.id,
        title: lesson.title,
        activityIds: lesson.activities.map((a) => a.id),
      });
      for (const a of lesson.activities) prompts.set(a.id, a.prompt?.text ?? '');
    }
  }
  return { worlds, lessons, prompts };
}

const packs = loadPacks();

/** `{ id, worldId, activityIds }` or undefined. */
const getLesson = (id) => packs.lessons.get(id);

/** `{ id, name, version, lessonIds, quests, open }` or undefined. */
const getWorld = (id) => packs.worlds.get(id);

/** Every world, in the game's order (worlds missing from the manifest last). */
const listWorlds = () =>
  [...packs.worlds.values()].sort(
    (a, b) => rank(WORLD_ORDER, a.id) - rank(WORLD_ORDER, b.id) || a.id.localeCompare(b.id),
  );
const rank = (list, id) => (list.includes(id) ? list.indexOf(id) : list.length);

/** An activity's prompt text, or '' if unknown. */
const activityPrompt = (id) => packs.prompts.get(id) ?? '';

/** Quest ID → its world's ID, for every quest in every pack. */
const questWorlds = new Map(
  [...packs.worlds.values()].flatMap((w) => w.quests.map((q) => [q.id, w.id])),
);

/** The world a quest belongs to, or undefined for a quest that doesn't exist. */
const questWorldOf = (id) => questWorlds.get(id);

module.exports = {
  CONTENT_DIR,
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  WORLDS_NOT_OPEN,
  loadPacks,
  getLesson,
  getWorld,
  listWorlds,
  activityPrompt,
  questWorldOf,
};
