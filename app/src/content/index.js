// Content loader: the JSON packs in content/, bundled with the app (MVP, SRS §6).
// Files are listed in packs.generated.js, which `npm run content:index` writes.
import { allLessonIds } from '../../../shared/paths.js';
import { assets, lessons, manifest, quests, worlds } from './packs.generated';

export { manifest };

/** Worlds in world-select order. */
export function listWorlds() {
  return manifest.worlds.map((id) => worlds[id]).filter(Boolean);
}

export function getWorld(worldId) {
  return worlds[worldId] ?? null;
}

export function getLesson(lessonId) {
  return lessons[lessonId] ?? null;
}

export function getQuests(worldId) {
  return quests[worldId] ?? [];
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
    allLessonIds(worlds[worldId]).flatMap((id) => lessons[id]?.activities ?? []),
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
