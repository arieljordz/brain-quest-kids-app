import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiRequest } from '../api/client';
import { storage } from '../stores/storage';
import { cleanStats, groupCount, isStale } from './logic';

/**
 * Group numbers from the server (Phase 6.0b): how many Questers explore each world and have lit
 * each crystal. Saved on the phone, so the last numbers show offline too; before the first fetch
 * nothing shows. Nothing is sent to get them.
 */
export const useStatsStore = create(
  persist(
    (set) => ({
      worlds: {},
      lessons: {},
      fetchedAt: 0,
      save: (stats) => set({ ...stats, fetchedAt: Date.now() }),
    }),
    {
      name: 'bq.stats',
      version: 1,
      storage,
      partialize: (s) => ({ worlds: s.worlds, lessons: s.lessons, fetchedAt: s.fetchedAt }),
    },
  ),
);

let fetching = false;

/** Fetches new numbers if the saved ones are over an hour old. Never throws. */
export async function refreshStats() {
  const store = useStatsStore.getState();
  if (fetching || !useStatsStore.persist.hasHydrated() || !isStale(store.fetchedAt)) return;
  fetching = true;
  try {
    const stats = cleanStats(await apiRequest('/stats'));
    if (stats) store.save(stats);
  } catch {
    // Offline or the server is asleep: keep the last numbers and try again later.
  } finally {
    fetching = false;
  }
}

/** Refreshes now and whenever the app comes back to the front. Returns a stop function. */
export function startStatsRefresh() {
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') refreshStats();
  });
  if (useStatsStore.persist.hasHydrated()) refreshStats();
  const unsub = useStatsStore.persist.onFinishHydration(() => refreshStats());
  return () => {
    sub.remove();
    unsub();
  };
}

/** Questers who explore this world, or null. */
export const useWorldPlayers = (worldId) => useStatsStore((s) => groupCount(s.worlds, worldId));

/** Questers who have lit this crystal, or null. */
export const useLessonPlayers = (lessonId) => useStatsStore((s) => groupCount(s.lessons, lessonId));
