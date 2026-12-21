'use strict';
/**
 * The game content the API uses (SRS §7): the worlds, lessons and quests results are re-checked
 * against, the badges, and the names the owner's dashboard shows.
 *
 * Since Phase 6.7c the content lives in MongoDB Atlas: services/contentService loads the releases
 * and hands the result to `useContentSet`. Until something is published (a new database, tests)
 * it comes from the content folder: CONTENT_DIR, or the repo's content/ (git ignores the downloaded
 * files in it). The world order always comes from that folder's manifest.json.
 */
const path = require('node:path');
const { allLessonIds } = require('../../../shared/paths');
const { readContentSet } = require('../../../content/scripts/contentSet');

const CONTENT_DIR = process.env.CONTENT_DIR
  ? path.resolve(process.env.CONTENT_DIR)
  : path.join(__dirname, '..', '..', '..', 'content');

/**
 * Worlds whose lessons aren't open to players yet, so the server takes no results for them.
 * Matches COMING_SOON in app/src/quests/logic.js. Read on every check, so tests can close a world
 * for a moment.
 */
const WORLDS_NOT_OPEN = new Set();

/**
 * What the API looks things up in, from a content set (`{ manifest, lessons, documents }`, see
 * content/scripts/contentSet.js). Exported for tests.
 */
function buildCatalog({ manifest, lessons: lessonSet, documents }) {
  const order = manifest?.worlds ?? [];
  const worlds = new Map();
  const lessons = new Map();
  const prompts = new Map();
  const questWorlds = new Map();
  const worldIds = [...documents.keys()]
    .filter((k) => k.startsWith('world:'))
    .map((k) => k.slice('world:'.length));
  for (const worldId of worldIds) {
    const world = documents.get(`world:${worldId}`);
    const quests = documents.get(`quests:${worldId}`) ?? [];
    worlds.set(worldId, {
      id: worldId,
      name: world.name,
      version: world.version,
      lessonIds: allLessonIds(world),
      quests,
      get open() {
        return !WORLDS_NOT_OPEN.has(this.id);
      },
    });
    for (const q of quests) questWorlds.set(q.id, worldId);
    for (const id of allLessonIds(world)) {
      const lesson = lessonSet.get(id);
      if (!lesson) continue;
      lessons.set(id, {
        id,
        worldId,
        title: lesson.title,
        activityIds: lesson.activities.map((a) => a.id),
      });
      for (const a of lesson.activities) prompts.set(a.id, a.prompt?.text ?? '');
    }
  }
  const rank = (id) => (order.includes(id) ? order.indexOf(id) : order.length);
  const achievements = (documents.get('achievements') ?? []).map((a) => ({
    id: a.id,
    name: a.name,
  }));
  return {
    worlds,
    lessons,
    prompts,
    questWorlds,
    achievements,
    achievementIds: new Set(achievements.map((a) => a.id)),
    skillNames: new Map((documents.get('skills') ?? []).map((s) => [s.tag, s.name])),
    worldOrder: [...worlds.values()]
      .sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id))
      .map((w) => w.id),
  };
}

/** The content folder as it is on disk (read once): what is used before anything is published. */
const diskSet = readContentSet(CONTENT_DIR);

let catalog = buildCatalog(diskSet);

/** Called by contentService with the published content. */
function useContentSet(set) {
  catalog = buildCatalog(set);
}

module.exports = {
  CONTENT_DIR,
  WORLDS_NOT_OPEN,
  diskSet,
  buildCatalog,
  useContentSet,
  /** `{ id, worldId, title, activityIds }` or undefined. */
  getLesson: (id) => catalog.lessons.get(id),
  /** `{ id, name, version, lessonIds, quests, open }` or undefined. */
  getWorld: (id) => catalog.worlds.get(id),
  /** Every world, in the game's order (worlds missing from the manifest last). */
  listWorlds: () => catalog.worldOrder.map((id) => catalog.worlds.get(id)),
  /** An activity's prompt text, or '' if unknown. */
  activityPrompt: (id) => catalog.prompts.get(id) ?? '',
  /** The world a quest belongs to, or undefined for a quest that doesn't exist. */
  questWorldOf: (id) => catalog.questWorlds.get(id),
  /** Every badge `{ id, name }`, in content order (GDD §11). */
  listAchievements: () => catalog.achievements,
  isAchievement: (id) => catalog.achievementIds.has(id),
  /** A skill tag's name for people, or the tag itself. */
  skillName: (tag) => catalog.skillNames.get(tag) ?? tag,
};
