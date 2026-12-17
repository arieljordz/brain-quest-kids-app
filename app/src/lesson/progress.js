import { levelProgress } from '../../../shared/levels.js';
import { lessonRewards, levelChange } from '../../../shared/rewards.js';

export { levelProgress };

/** A child who hasn't finished a lesson yet. */
export const EMPTY_PROGRESS = {
  xp: 0,
  coins: 0,
  lessons: {}, // lessonId → { bestStars, completions }
  celebratedLevel: 1, // the highest level whose level-up celebration has been shown
};

/**
 * Adds a finished lesson run to a child's progress. Returns the new progress and the outcome the
 * rewards screen shows (stars, XP, coins with a breakdown, totals before, and any level-up).
 */
export function applyLessonRun(progress, lessonId, attempts) {
  const before = { ...EMPTY_PROGRESS, ...progress };
  const previous = before.lessons[lessonId];
  const rewards = lessonRewards(attempts, previous);
  const next = {
    ...before,
    xp: before.xp + rewards.xp,
    coins: before.coins + rewards.coins,
    lessons: {
      ...before.lessons,
      [lessonId]: { bestStars: rewards.bestStars, completions: (previous?.completions ?? 0) + 1 },
    },
  };
  return {
    progress: next,
    outcome: {
      ...rewards,
      lessonId,
      xpBefore: before.xp,
      coinsBefore: before.coins,
      levelUp: levelChange(before.xp, rewards.xp),
    },
  };
}

/** What the HUD shows. */
export function statsOf(progress) {
  const p = { ...EMPTY_PROGRESS, ...progress };
  const totalStars = Object.values(p.lessons).reduce((sum, l) => sum + (l.bestStars ?? 0), 0);
  return { ...levelProgress(p.xp), xp: p.xp, coins: p.coins, totalStars };
}

/** True if this run reached a level whose celebration hasn't been shown yet. */
export function shouldCelebrate(outcome, celebratedLevel = 1) {
  return Boolean(outcome?.levelUp) && outcome.levelUp.to > celebratedLevel;
}
