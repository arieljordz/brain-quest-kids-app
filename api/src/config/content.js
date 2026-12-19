'use strict';
/**
 * Read-only game content the API needs, loaded once from the repo's content/ folder: the worlds,
 * lessons and quests results are re-checked against, and the badge IDs (SRS §7).
 */
const fs = require('node:fs');
const path = require('node:path');

const CONTENT_DIR = path.join(__dirname, '..', '..', '..', 'content');
const PACKS_DIR = path.join(CONTENT_DIR, 'packs');

const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), 'utf8'));

/** Every badge ID (content/global/achievements.json, GDD §11). */
const ACHIEVEMENT_IDS = new Set(
  readJson(CONTENT_DIR, 'global', 'achievements.json').map((a) => a.id),
);

/**
 * Worlds whose lessons aren't open to players yet, so the server takes no results for them.
 * Matches COMING_SOON in app/src/quests/logic.js. Letterwood opened in 4.1. Read on every check, so
 * tests can close a world for a moment.
 */
const WORLDS_NOT_OPEN = new Set();

/** Loads every pack: worlds by id and lessons by id. Exported for tests. */
function loadPacks(packsDir = PACKS_DIR) {
  const worlds = new Map();
  const lessons = new Map();
  for (const dir of fs.readdirSync(packsDir, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const world = readJson(packsDir, dir.name, 'world.json');
    const questsFile = path.join(packsDir, dir.name, 'quests.json');
    const quests = fs.existsSync(questsFile) ? readJson(questsFile) : [];
    worlds.set(world.id, {
      id: world.id,
      version: world.version,
      lessonIds: world.lessons.map((l) => l.id),
      quests,
      get open() {
        return !WORLDS_NOT_OPEN.has(this.id);
      },
    });
    for (const { id } of world.lessons) {
      const lesson = readJson(packsDir, dir.name, 'lessons', `${id}.json`);
      lessons.set(id, {
        id,
        worldId: world.id,
        activityIds: lesson.activities.map((a) => a.id),
      });
    }
  }
  return { worlds, lessons };
}

const packs = loadPacks();

/** `{ id, worldId, activityIds }` or undefined. */
const getLesson = (id) => packs.lessons.get(id);

/** `{ id, version, lessonIds, quests, open }` or undefined. */
const getWorld = (id) => packs.worlds.get(id);

/** Quest ID → its world's ID, for every quest in every pack. */
const questWorlds = new Map(
  [...packs.worlds.values()].flatMap((w) => w.quests.map((q) => [q.id, w.id])),
);

/** The world a quest belongs to, or undefined for a quest that doesn't exist. */
const questWorldOf = (id) => questWorlds.get(id);

module.exports = {
  CONTENT_DIR,
  ACHIEVEMENT_IDS,
  WORLDS_NOT_OPEN,
  loadPacks,
  getLesson,
  getWorld,
  questWorldOf,
};
