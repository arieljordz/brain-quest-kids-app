import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiRequest } from '../api/client';
import { storage } from '../stores/storage';
import {
  achievements as bundledAchievements,
  contentRelease,
  lessons as bundledLessons,
  quests as bundledQuests,
  worlds as bundledWorlds,
} from './packs.generated';
import { CONTENT_FORMAT, applyUpdate, isDue, startingState } from './logic';

/**
 * Content downloaded from the server (Phases 6.7a–6.7c, SRS §6), saved on the phone so it works
 * offline. The app has the content of `contentRelease` built in; this holds the lessons, worlds,
 * quests and badges changed since, as the server published them. The game never waits for a download: it asks when it opens and when
 * it comes back after a while, and plays what it has. Only the format and release numbers are
 * sent, nothing about the player.
 */
export const useContentStore = create(
  persist(
    (set) => ({
      release: contentRelease,
      lessons: {}, // lessonId → lesson, newer than the built-in one
      documents: {}, // "world:<id>", "quests:<id>", "achievements" → newer than built in
      checkedAt: 0,
      save: (next) => set({ ...next, checkedAt: Date.now() }),
      checked: () => set({ checkedAt: Date.now() }),
    }),
    {
      name: 'bq.content',
      version: 1,
      storage,
      partialize: ({ release, lessons, documents, checkedAt }) => ({
        release,
        lessons,
        documents,
        checkedAt,
      }),
      // Content saved before this app build's own release is older than the built-in content.
      merge: (saved, current) => ({
        ...current,
        ...startingState(saved, contentRelease),
        checkedAt: saved?.checkedAt ?? 0,
      }),
    },
  ),
);

let fetching = false;

/** The built-in version of a document. */
function bundledDocument(key) {
  const [kind, id] = String(key).split(':');
  if (kind === 'world') return bundledWorlds[id] ?? null;
  if (kind === 'quests') return bundledQuests[id] ?? null;
  if (kind === 'achievements') return bundledAchievements;
  return null;
}

/** Asks the server for content changed since the phone's release. Never throws. */
export async function refreshContent({ force = false } = {}) {
  const store = useContentStore.getState();
  if (fetching || !useContentStore.persist.hasHydrated()) return;
  if (!force && !isDue(store.checkedAt)) return;
  fetching = true;
  try {
    const since = Math.max(store.release, contentRelease);
    const answer = await apiRequest(`/content?format=${CONTENT_FORMAT}&since=${since}`);
    const next = applyUpdate(store, answer, {
      lesson: (id) => bundledLessons[id] ?? null,
      document: bundledDocument,
    });
    if (next) store.save(next);
    else store.checked();
  } catch {
    // Offline or the server is asleep: keep what the phone has and try again later.
  } finally {
    fetching = false;
  }
}

/** Checks now and whenever the app comes back to the front. Returns a stop function. */
export function startContentRefresh() {
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') refreshContent();
  });
  const onOpen = () => refreshContent({ force: true });
  if (useContentStore.persist.hasHydrated()) onOpen();
  const unsub = useContentStore.persist.onFinishHydration(onOpen);
  return () => {
    sub.remove();
    unsub();
  };
}
