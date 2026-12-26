import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiRequest } from '../api/client';
import { MAP_TRIAL } from '../config';
import { getWorld } from '../content';
import { usePlayerStore } from '../stores/playerStore';
import { storage } from '../stores/storage';
import appConfig from '../../app.json';
import { afterFailure, lessonResultBody, newResultId, oneAtATime, retryDelayMs } from './logic';

const APP_VERSION = appConfig.expo.version;

/**
 * Sending anonymous play results to the server (SRS §7), for statistics only: the game never
 * waits for it. Each finished lesson goes into a queue saved on the phone, then is sent with this
 * install's random ID. A result that can't be sent (no network, server down) waits and is tried
 * again: every 15 seconds at first, when the app comes back to the front, and after the next
 * lesson. The server counts a result once even if it arrives twice.
 */
export const useResultQueue = create(
  persist(
    (set) => ({
      items: [], // request bodies, in the order they were played
      failures: 0, // failed sends in a row, for the retry delay
      nextTryAt: 0,

      add: (body) => set((s) => ({ items: [...s.items, body], nextTryAt: 0 })),
      remove: (resultId) =>
        set((s) => ({ items: s.items.filter((b) => b.clientResultId !== resultId) })),
      sent: () => set({ failures: 0, nextTryAt: 0 }),
      failed: () =>
        set((s) => ({
          failures: s.failures + 1,
          nextTryAt: Date.now() + retryDelayMs(s.failures + 1),
        })),
    }),
    {
      name: 'bq.results',
      version: 1,
      storage,
      partialize: (s) => ({ items: s.items }),
    },
  ),
);

/** Adds a finished lesson run (and the progress after it) to the queue and tries to send it. */
export function saveLessonResult(lesson, run, progress, finishedAt = Date.now()) {
  if (MAP_TRIAL) return; // the test build is not play: nothing is kept or sent
  const body = lessonResultBody({
    id: newResultId(),
    lessonId: lesson.id,
    contentVersion: getWorld(lesson.worldId)?.version ?? '0.0.0',
    appVersion: APP_VERSION,
    attempts: run.attempts,
    startedAt: run.startedAt || finishedAt,
    finishedAt,
    progress,
  });
  useResultQueue.getState().add(body);
  sendResults().catch(() => {});
}

/**
 * Sends the queued results in order, one at a time. Stops at the first one that has to wait.
 * Calls during a send share it.
 */
const sendOnce = oneAtATime(sendQueued);
export const sendResults = ({ force = false } = {}) => sendOnce(force);

async function sendQueued(force) {
  // The install ID is read from the phone first, so a fresh one is never sent by mistake.
  if (!usePlayerStore.persist.hasHydrated()) return;
  const { installId } = usePlayerStore.getState();
  for (;;) {
    const queue = useResultQueue.getState();
    const body = queue.items[0];
    if (!body || (!force && Date.now() < queue.nextTryAt)) return;
    try {
      await apiRequest(`/installs/${installId}/lesson-results`, { method: 'POST', body });
      queue.remove(body.clientResultId);
      queue.sent();
    } catch (err) {
      if (afterFailure(err) === 'drop') {
        queue.remove(body.clientResultId);
        continue;
      }
      queue.failed();
      return;
    }
  }
}

/** Retries unsent results while the app is open. Returns a function that stops it. */
export function startResultSync() {
  const tick = () => {
    if (useResultQueue.getState().items.length) sendResults().catch(() => {});
  };
  const timer = setInterval(tick, 15000);
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') sendResults({ force: true }).catch(() => {});
  });
  tick();
  return () => {
    clearInterval(timer);
    sub.remove();
  };
}
