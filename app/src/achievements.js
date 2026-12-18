/**
 * Badges (content/global/achievements.json, GDD §11), shown as emoji until the drawn art arrives
 * in 4.5. The rules for unlocking them are in shared/achievements.js.
 */
import catalog from '../../content/global/achievements.json';

export { achievementFacts, achievementProgress } from '../../shared/achievements.js';

/** Every badge, in trophy-room order. */
export const ACHIEVEMENTS = catalog;

const BY_ID = new Map(catalog.map((a) => [a.id, a]));

export const getAchievement = (id) => BY_ID.get(id) ?? null;
