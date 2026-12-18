'use strict';
/**
 * Read-only game content the API needs, loaded once from the repo's content/ folder: avatars,
 * and the worlds, lessons and quests the server re-checks lesson results against (SRS §7.3).
 */
const fs = require('node:fs');
const path = require('node:path');

const CONTENT_DIR = path.join(__dirname, '..', '..', '..', 'content');
const PACKS_DIR = path.join(CONTENT_DIR, 'packs');

const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), 'utf8'));

const avatars = readJson(CONTENT_DIR, 'global', 'avatars.json');

/** Shop and quest items by ID (content/global/items.json). */
const items = new Map(readJson(CONTENT_DIR, 'global', 'items.json').map((i) => [i.id, i]));

/** `{ id, name, slot, source, price?, levelRequired }` or undefined. */
const getItem = (id) => items.get(id);

/** Badges in content order (content/global/achievements.json, GDD §11). */
const ACHIEVEMENTS = readJson(CONTENT_DIR, 'global', 'achievements.json');

/** Skill tag → the name parents see (content/global/skills.json). */
const skillNames = new Map(
  readJson(CONTENT_DIR, 'global', 'skills.json').map((sk) => [sk.tag, sk.name]),
);
const skillName = (tag) => skillNames.get(tag) ?? tag;

/** Valid avatar IDs, e.g. "avatar.fox" (content/global/avatars.json). */
const AVATAR_IDS = avatars.map((a) => a.id);

/**
 * Worlds whose lessons aren't open to children yet, so the server takes no results for them.
 * Matches COMING_SOON in app/src/quests/logic.js. Letterwood opened in 4.1. Read on every check, so
 * tests can close a world for a moment.
 */
const WORLDS_NOT_OPEN = new Set();

/** Loads every pack: worlds by id and lessons by id. Exported for tests. */
function loadPacks(packsDir = PACKS_DIR) {
  const worlds = new Map();
  const lessons = new Map();
  const activityTags = new Map();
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
      for (const a of lesson.activities) activityTags.set(a.id, a.skillTags ?? []);
    }
  }
  return { worlds, lessons, activityTags };
}

const packs = loadPacks();

/** `{ id, worldId, activityIds }` or undefined. */
const getLesson = (id) => packs.lessons.get(id);

/** `{ id, version, lessonIds, quests, open }` or undefined. */
const getWorld = (id) => packs.worlds.get(id);

/** An activity's skill tags, for the parent report (empty if it's no longer in the content). */
const skillTagsOf = (activityId) => packs.activityTags.get(activityId) ?? [];

/** Every world as `{ id, lessonIds }`, for the world badges. */
const listWorlds = () => [...packs.worlds.values()].map(({ id, lessonIds }) => ({ id, lessonIds }));

module.exports = {
  CONTENT_DIR,
  AVATAR_IDS,
  ACHIEVEMENTS,
  WORLDS_NOT_OPEN,
  loadPacks,
  getLesson,
  getWorld,
  listWorlds,
  skillTagsOf,
  skillName,
  getItem,
};
