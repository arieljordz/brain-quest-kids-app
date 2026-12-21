// Content loader (SRS §6). The app is built with the content of one release, downloaded from the
// API before the build (Phase 6.7c) and listed in packs.generated.js. Lessons, worlds, quests and
// badges changed on the server since then come from content/updates.js (Phases 6.7a–6.7c).
import { allLessonIds } from '../../../shared/paths.js';
import { achievements, assets, lessons, manifest, quests, worlds } from './packs.generated';
import { useContentStore } from './updates';

export { manifest };

const downloaded = (key) => useContentStore.getState().documents?.[key];

/** Worlds in world-select order. */
export function listWorlds() {
  return manifest.worlds.map(getWorld).filter(Boolean);
}

export function getWorld(worldId) {
  return downloaded(`world:${worldId}`) ?? worlds[worldId] ?? null;
}

/** Every badge, in trophy-room order (GDD §11). */
export function listAchievements() {
  return downloaded('achievements') ?? achievements;
}

/** The newest version of a lesson the phone has: downloaded, or built in. */
export function getLesson(lessonId) {
  return useContentStore.getState().lessons[lessonId] ?? lessons[lessonId] ?? null;
}

/**
 * Re-renders when downloaded content changes, for screens that show worlds, lessons, quests or
 * badges. Returns the release the phone has, which changes with every update.
 */
export const useContentUpdates = () => useContentStore((s) => s.release);

// The lesson being played keeps the version it started with, even if a newer one downloads
// meanwhile (Phase 6.7a): its activities, results and rewards must match.
let played = null;

/** Called when a run starts (lessonStore.start) and is thrown away. */
export function pinLesson(lessonId) {
  played = lessonId ? { id: lessonId, lesson: getLesson(lessonId) } : null;
}

/** The lesson as the current run started it: for the play, results and rewards screens. */
export function getPlayedLesson(lessonId) {
  return played?.id === lessonId && played.lesson ? played.lesson : getLesson(lessonId);
}

export function getQuests(worldId) {
  return downloaded(`quests:${worldId}`) ?? quests[worldId] ?? [];
}

/** "numeria.l01.a03" → "numeria.l01" */
export function lessonIdOf(activityId) {
  return String(activityId).split('.').slice(0, 2).join('.');
}

/** "numeria.l01.a03" → "numeria" */
export function worldIdOf(id) {
  return String(id).split('.')[0];
}

export function getActivity(activityId) {
  const lesson = getLesson(lessonIdOf(activityId));
  return lesson?.activities.find((a) => a.id === activityId) ?? null;
}

/** Every activity in every lesson, in pack order. Used by the dev playground. */
export function listActivities() {
  return manifest.worlds.flatMap((worldId) =>
    allLessonIds(getWorld(worldId)).flatMap((id) => getLesson(id)?.activities ?? []),
  );
}

/**
 * Image or sound for a tile's "assets/..." path, inside the pack the content belongs to.
 * Returns a bundled module (for <Image source>) or null if it isn't bundled.
 */
export function resolveAsset(contentId, assetPath) {
  if (!assetPath) return null;
  return assets[`${worldIdOf(contentId)}/${assetPath}`] ?? null;
}
