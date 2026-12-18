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

/**
 * What each child wears, changed on this device and not yet saved on the server (the wardrobe works
 * offline). Only the latest choice per child is kept; it goes out with the results.
 */
export const useEquipQueue = create(
  persist(
    (set) => ({
      byChild: {}, // childId → { hat, outfit, accessory, pet }
      put: (childId, equipped) => set((s) => ({ byChild: { ...s.byChild, [childId]: equipped } })),
      // Sent (or refused): forget it, unless the child changed their look again meanwhile.
      done: (childId, equipped) =>
        set((s) => {
          if (s.byChild[childId] !== equipped) return s;
          const { [childId]: _sent, ...rest } = s.byChild;
          return { byChild: rest };
        }),
      forgetChild: (childId) =>
        set((s) => {
          const { [childId]: _gone, ...rest } = s.byChild;
          return { byChild: rest };
        }),
    }),
    {
      name: 'bq.equipped',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ byChild: s.byChild }),
    },
  ),
);

const signedIn = () => useAuthStore.getState().status === 'signedIn';
const waitingFor = (childId) => useResultQueue.getState().items.some((i) => i.childId === childId);
const somethingToSend = () =>
  useResultQueue.getState().items.length > 0 ||
  Object.keys(useEquipQueue.getState().byChild).length > 0;

/**
 * Takes the server's copy of a child's progress, once none of their results are waiting (the
 * device's copy already includes those). A look chosen on this device and not yet sent is kept.
 */
function applyServer(childId, progress) {
  if (waitingFor(childId)) return;
  useProgressStore.getState().restore(childId, progress);
  const look = useEquipQueue.getState().byChild[childId];
  if (look) useProgressStore.getState().setEquipped(childId, look);
}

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
      return finish(latest);
    }
  }
  // Then each child's new look, unless the server can't be reached.
  const due = force || Date.now() >= useResultQueue.getState().nextTryAt;
  for (const [childId, equipped] of Object.entries(useEquipQueue.getState().byChild)) {
    if (!signedIn() || !due) break;
    try {
      const res = await authedRequest(`/children/${childId}/equipped`, {
        method: 'PUT',
        body: equipped,
      });
      useEquipQueue.getState().done(childId, equipped);
      latest.set(childId, res.progress);
    } catch (err) {
      if (afterFailure(err) === 'drop') {
        useEquipQueue.getState().done(childId, equipped);
        continue;
      }
      useResultQueue.getState().failed();
      break;
    }
  }
  return finish(latest);
}

// The server's copy wins once a child has nothing left to send.
function finish(latest) {
  for (const [childId, progress] of latest) applyServer(childId, progress);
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
    applyServer(childId, progress);
  } catch {
    // Offline: play on with the device's copy.
  }
}

/** Retries unsent results while the app is open. Returns a function that stops it. */
export function startResultSync() {
  const tick = () => {
    if (somethingToSend()) sendResults().catch(() => {});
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

/** Thrown by buyItem when the server can't be reached, or earlier lessons couldn't be sent yet. */
export const OFFLINE = 'OFFLINE';

/**
 * Buys an item (needs the server: it checks the coins). Lessons not sent yet go first, so the
 * server counts every coin the child has earned. Then the server's copy replaces the device's.
 */
export async function buyItem(childId, itemId) {
  await sendResults({ force: true }).catch(() => {});
  if (!signedIn() || waitingFor(childId))
    throw Object.assign(new Error(OFFLINE), { code: OFFLINE });
  let res;
  try {
    res = await authedRequest(`/children/${childId}/purchases`, {
      method: 'POST',
      body: { itemId },
    });
  } catch (err) {
    if (!err?.status) throw Object.assign(new Error(OFFLINE), { code: OFFLINE });
    throw err;
  }
  applyServer(childId, res.progress);
  return res;
}

/** Puts on an owned item, or takes it off. Works offline; the new look is sent when it can be. */
export function wearItem(childId, equipped) {
  useProgressStore.getState().setEquipped(childId, equipped);
  useEquipQueue.getState().put(childId, equipped);
  sendResults({ force: true }).catch(() => {});
}

export { progressFromServer };
