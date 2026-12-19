import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './storage';

/**
 * Settings for this phone (SRS §6): music and sound effects switch on and off separately
 * (GDD §12).
 */
export const useSettingsStore = create(
  persist(
    (set) => ({
      music: true,
      sounds: true,
      setMusic: (music) => set({ music }),
      setSounds: (sounds) => set({ sounds }),
    }),
    {
      name: 'bq.settings',
      version: 1,
      storage,
      partialize: ({ music, sounds }) => ({ music, sounds }),
    },
  ),
);
