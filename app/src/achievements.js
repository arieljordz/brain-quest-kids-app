/**
 * Badges (GDD §11), shown as emoji until the drawn art arrives in 4.5. Built in with the content,
 * and since Phase 6.7c a newer version downloads like lessons do. The rules for unlocking them are
 * in shared/achievements.js.
 */
import { listAchievements } from './content';

export { achievementFacts, achievementProgress } from '../../shared/achievements.js';
export { listAchievements };

export const getAchievement = (id) => listAchievements().find((a) => a.id === id) ?? null;
