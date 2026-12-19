import {
  currentQuest,
  newlyCompletedQuests,
  questProgress,
  questTarget,
  questsOnPath,
} from '../../../shared/quests.js';
import { lessonIdsByPath } from '../../../shared/paths.js';

export { currentQuest, newlyCompletedQuests, questProgress, questTarget, questsOnPath };

/**
 * Worlds whose lessons aren't written yet: no map and no quests. Add a world here (and to
 * WORLDS_NOT_OPEN in api/src/config/content.js) until its lessons are in. Letterwood opened in 4.1.
 */
export const COMING_SOON = new Set();

/**
 * Worlds still on their sample lessons. Their "finish the world" quests wait, so no one masters a
 * world after one sample lesson. Add a world here while its lessons are being written and remove
 * it when they are all in. Numeria's lessons came in 3.3.
 */
export const LESSONS_STILL_COMING = new Set();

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
  // Each quest counts the lessons of its own path (Phase 6.3a).
  const lessonIds = lessonIdsByPath(world);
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
