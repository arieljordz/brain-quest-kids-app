import {
  currentQuest,
  newlyCompletedQuests,
  questProgress,
  questRewards,
  questTarget,
} from '../../../shared/quests.js';

export { currentQuest, newlyCompletedQuests, questProgress, questRewards, questTarget };

/** Worlds whose lessons aren't written yet: no map and no quests. Letterwood opens in 4.1. */
export const COMING_SOON = new Set(['letterwood']);

/**
 * Worlds still on their sample lessons: Numeria until 3.3 adds its real ones. Their "finish the
 * world" quests wait, so no one becomes Master of Numeria after the one sample lesson. Remove a
 * world from here when its lessons are all in.
 */
export const LESSONS_STILL_COMING = new Set(['numeria']);

/** A quest that can't be done yet because its world's lessons aren't all written. */
export function isWaiting(worldId, quest) {
  return LESSONS_STILL_COMING.has(worldId) && quest?.goal?.type === 'complete_world';
}

/** The quests that lessons can complete now. */
export function questsInPlay(worldId, quests) {
  return (quests ?? []).filter((q) => !isWaiting(worldId, q));
}

/**
 * A world's quests as the quest log and the quest giver show them, in content order:
 * `{ quest, progress, target, done, completed, waiting }`. `completed` means the reward was given;
 * `waiting` means its world's lessons aren't all written yet.
 */
export function questStatus(world, quests, bestStars, completed = {}) {
  const lessonIds = (world?.lessons ?? []).map((l) => l.id);
  return (quests ?? []).map((quest) => {
    const p = questProgress(quest, lessonIds, bestStars);
    const isCompleted = Boolean(completed?.[quest.id]);
    // A completed quest shows a full bar even if content later grew the world.
    const waiting = !isCompleted && isWaiting(world?.id, quest);
    return {
      quest,
      ...p,
      progress: isCompleted ? p.target : waiting ? 0 : p.progress,
      done: waiting ? false : p.done,
      completed: isCompleted,
      waiting,
    };
  });
}
