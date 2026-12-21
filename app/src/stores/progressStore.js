import { useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { badgeWorlds, lessonIdsByPath } from '../../../shared/paths.js';
import { listAchievements } from '../achievements';
import { getLesson, getQuests, getWorld, listWorlds } from '../content';
import { EMPTY_PROGRESS, applyLessonRun, bestStarsOf } from '../lesson/progress';
import { questsInPlay } from '../quests/logic';
import { storage } from './storage';

/**
 * The player's XP, best stars per lesson, quests and badges (GDD §7–11), saved on this phone. The
 * phone is the only copy the game needs: rewards are worked out here with the shared rules, and
 * play results are sent to the server only for statistics (sync/index.js).
 */
export const useProgressStore = create(
  persist(
    (set, get) => ({
      progress: EMPTY_PROGRESS,

      // Adds a finished lesson run and returns what it gave (see lesson/progress.js).
      applyLesson: (lessonId, attempts) => {
        const { progress, outcome } = applyLessonRun(
          get().progress,
          lessonId,
          attempts,
          worldOf(lessonId),
          Date.now(),
          badgeRules(),
        );
        set({ progress });
        return outcome;
      },

      // The level-up celebration for `level` has been shown.
      markCelebrated: (level) =>
        set((s) => {
          const p = { ...EMPTY_PROGRESS, ...s.progress };
          return level <= p.celebratedLevel ? s : { progress: { ...p, celebratedLevel: level } };
        }),

      // The guide has told the player about these quests (the map's quest giver).
      markQuestsGiven: (questIds) =>
        set((s) => {
          const p = { ...EMPTY_PROGRESS, ...s.progress };
          const given = { ...p.questsGiven };
          for (const id of questIds) given[id] = true;
          return { progress: { ...p, questsGiven: given } };
        }),
    }),
    {
      name: 'bq.progress',
      version: 1,
      storage,
      partialize: (s) => ({ progress: s.progress }),
    },
  ),
);

/** A lesson's world for quest progress: its lesson ids per path, in map order, and its quests. */
function worldOf(lessonId) {
  const worldId = getLesson(lessonId)?.worldId;
  const world = worldId ? getWorld(worldId) : null;
  if (!world) return null;
  return {
    lessonIds: lessonIdsByPath(world),
    quests: questsInPlay(world.id, getQuests(world.id)),
  };
}

/** What the badges are checked against (lesson/progress.js applyLessonRun). */
function badgeRules() {
  return {
    achievements: listAchievements(),
    worlds: badgeWorlds(listWorlds()),
  };
}

/** The player's progress (empty until they finish a lesson). */
export function useProgress() {
  return useProgressStore((s) => s.progress) ?? EMPTY_PROGRESS;
}

/** Lesson id → best stars, for the map and world select (unlocks come from these). */
export function useBestStars() {
  const lessons = useProgressStore((s) => s.progress?.lessons);
  return useMemo(() => bestStarsOf({ lessons }), [lessons]);
}
