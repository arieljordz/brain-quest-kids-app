import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLesson, getQuests, getWorld } from '../content';
import { EMPTY_PROGRESS, applyLessonRun, bestStarsOf } from '../lesson/progress';
import { questsInPlay } from '../quests/logic';

/**
 * Each child's XP, coins, best stars per lesson and quests, saved on this device (GDD §7–10). Kept by
 * child ID, so children never share stats. Moves to SQLite in 5.1 and syncs with the server in
 * 3.4; until then the server's playerStats stay at zero.
 */
export const useProgressStore = create(
  persist(
    (set, get) => ({
      byChild: {},

      // Adds a finished lesson run and returns what it gave (see lesson/progress.js).
      applyLesson: (childId, lessonId, attempts) => {
        const { progress, outcome } = applyLessonRun(
          get().byChild[childId],
          lessonId,
          attempts,
          worldOf(lessonId),
        );
        set((s) => ({ byChild: { ...s.byChild, [childId]: progress } }));
        return outcome;
      },

      // The level-up celebration for `level` has been shown.
      markCelebrated: (childId, level) =>
        set((s) => {
          const p = { ...EMPTY_PROGRESS, ...s.byChild[childId] };
          if (level <= p.celebratedLevel) return s;
          return { byChild: { ...s.byChild, [childId]: { ...p, celebratedLevel: level } } };
        }),

      // The guide has told the child about these quests (the map's quest giver).
      markQuestsGiven: (childId, questIds) =>
        set((s) => {
          const p = { ...EMPTY_PROGRESS, ...s.byChild[childId] };
          const given = { ...p.questsGiven };
          for (const id of questIds) given[id] = true;
          return { byChild: { ...s.byChild, [childId]: { ...p, questsGiven: given } } };
        }),

      // A child profile was deleted: delete their progress from this device too.
      forgetChild: (childId) =>
        set((s) => {
          const { [childId]: _gone, ...rest } = s.byChild;
          return { byChild: rest };
        }),
    }),
    {
      name: 'bq.progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ byChild: s.byChild }),
    },
  ),
);

/** A lesson's world for quest progress: its lesson ids in map order and its quests. */
function worldOf(lessonId) {
  const worldId = getLesson(lessonId)?.worldId;
  const world = worldId ? getWorld(worldId) : null;
  if (!world) return null;
  return {
    lessonIds: world.lessons.map((l) => l.id),
    quests: questsInPlay(world.id, getQuests(world.id)),
  };
}

/** The active child's progress (empty until they finish a lesson). */
export function useChildProgress(childId) {
  return useProgressStore((s) => (childId ? s.byChild[childId] : undefined)) ?? EMPTY_PROGRESS;
}

/** Lesson id → best stars for a child, for the map and world select (unlocks come from these). */
export function useBestStars(childId) {
  const lessons = useProgressStore((s) => (childId ? s.byChild[childId]?.lessons : undefined));
  return useMemo(() => bestStarsOf({ lessons }), [lessons]);
}
