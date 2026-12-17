import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EMPTY_PROGRESS, applyLessonRun } from '../lesson/progress';

/**
 * Each child's XP, coins and best stars per lesson, saved on this device (GDD §7–8). Kept by
 * child ID, so children never share stats. Moves to SQLite in 5.1 and syncs with the server in
 * 3.4; until then the server's playerStats stay at zero.
 */
export const useProgressStore = create(
  persist(
    (set, get) => ({
      byChild: {},

      // Adds a finished lesson run and returns what it gave (see lesson/progress.js).
      applyLesson: (childId, lessonId, attempts) => {
        const { progress, outcome } = applyLessonRun(get().byChild[childId], lessonId, attempts);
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

/** The active child's progress (empty until they finish a lesson). */
export function useChildProgress(childId) {
  return useProgressStore((s) => (childId ? s.byChild[childId] : undefined)) ?? EMPTY_PROGRESS;
}

/** Lesson id → best stars for a child, for the map and world select (unlocks come from these). */
export function useBestStars(childId) {
  const lessons = useProgressStore((s) => (childId ? s.byChild[childId]?.lessons : undefined));
  return useMemo(
    () =>
      Object.fromEntries(Object.entries(lessons ?? {}).map(([id, l]) => [id, l.bestStars ?? 0])),
    [lessons],
  );
}
