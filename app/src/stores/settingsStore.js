import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';

/**
 * Settings for this phone (SRS §6): music and sound effects switch on and off separately
 * (GDD §12), and the path each world map last showed (Phase 6.3a).
 */
export const useSettingsStore = create(
  persist(
    (set) => ({
      music: true,
      sounds: true,
      mapPaths: {}, // worldId → the path tab last open on its map
      setMusic: (music) => set({ music }),
      setSounds: (sounds) => set({ sounds }),
      setMapPath: (worldId, pathId) =>
        set((s) => ({ mapPaths: { ...s.mapPaths, [worldId]: pathId } })),
    }),
    {
      name: 'bq.settings',
      version: 1,
      storage,
      partialize: ({ music, sounds, mapPaths }) => ({ music, sounds, mapPaths }),
    },
  ),
);
