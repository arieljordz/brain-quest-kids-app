import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authedRequest } from '../auth/session';
import { getWorld } from '../content';
import { useAuthStore } from '../stores/authStore';
import { useProgressStore } from '../stores/progressStore';
import {
  afterFailure,
  lessonResultBody,
  newResultId,
  oneAtATime,
  progressFromServer,
  retryDelayMs,
} from './logic';

/**
 * Saving progress to the server (SRS §7.3). Each finished lesson goes into a queue kept on the
 * device, then is sent. A result that can't be sent (no network, server down) waits and is tried
 * again: every 15 seconds at first, when the app comes back to the front, and after the next
 * lesson. The server counts a result once even if it arrives twice.
 *
 * The rewards screen doesn't wait for any of this: the app works out rewards with the same rules
 * as the server, and the server's copy replaces the device's once nothing is left to send.
 */
export const useResultQueue = create(
  persist(
    (set) => ({
      items: [], // { childId, body } in the order they were played
      failures: 0, // failed sends in a row, for the retry delay
      nextTryAt: 0,

      add: (item) => set((s) => ({ items: [...s.items, item], nextTryAt: 0 })),
      remove: (resultId) =>
        set((s) => ({ items: s.items.filter((i) => i.body.clientResultId !== resultId) })),
      sent: () => set({ failures: 0, nextTryAt: 0 }),
      failed: () =>
        set((s) => ({
          failures: s.failures + 1,
          nextTryAt: Date.now() + retryDelayMs(s.failures + 1),
        })),
      // A child was deleted: their unsent results can't be saved anywhere.
      forgetChild: (childId) =>
        set((s) => ({ items: s.items.filter((i) => i.childId !== childId) })),
    }),
    {
      name: 'bq.results',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items }),
    },
  ),
);

const signedIn = () => useAuthStore.getState().status === 'signedIn';
const waitingFor = (childId) => useResultQueue.getState().items.some((i) => i.childId === childId);

/** Adds a finished lesson run to the queue and tries to send it. */
export function saveLessonResult(childId, lesson, run, finishedAt = Date.now()) {
  const body = lessonResultBody({
    id: newResultId(),
    lessonId: lesson.id,
    contentVersion: getWorld(lesson.worldId)?.version ?? '0.0.0',
    attempts: run.attempts,
    startedAt: run.startedAt || finishedAt,
    finishedAt,
  });
  useResultQueue.getState().add({ childId, body });
  sendResults().catch(() => {});
}

/**
 * Sends the queued results in order, one at a time. Stops at the first one that has to wait.
 * Returns once nothing more can be sent right now. Calls during a send share it.
 */
const sendOnce = oneAtATime(sendQueued);
export const sendResults = ({ force = false } = {}) => sendOnce(force);

async function sendQueued(force) {
  const latest = new Map(); // childId → their progress from the last answer
  while (signedIn()) {
    const queue = useResultQueue.getState();
    const item = queue.items[0];
    if (!item || (!force && Date.now() < queue.nextTryAt)) break;
    try {
      const res = await authedRequest(`/children/${item.childId}/lesson-results`, {
        method: 'POST',
        body: item.body,
      });
      queue.remove(item.body.clientResultId);
      queue.sent();
      latest.set(item.childId, res.progress);
    } catch (err) {
      if (afterFailure(err) === 'drop') {
        queue.remove(item.body.clientResultId);
        continue;
      }
      queue.failed();
      break;
    }
  }
  // The server's copy wins once a child has nothing left to send.
  for (const [childId, progress] of latest) {
    if (!waitingFor(childId)) useProgressStore.getState().restore(childId, progress);
  }
}

/**
 * Brings a child's progress on this device in line with the server's, when they're picked on
 * "Who's playing?". Unsent results go first; if some still can't be sent, the device's copy
 * (which already includes them) is kept until they are.
 */
export async function syncChild(childId) {
  await sendResults({ force: true }).catch(() => {});
  if (!signedIn() || waitingFor(childId)) return;
  try {
    const progress = await authedRequest(`/children/${childId}/progress`);
    if (!waitingFor(childId)) useProgressStore.getState().restore(childId, progress);
  } catch {
    // Offline: play on with the device's copy.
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

export { progressFromServer };
