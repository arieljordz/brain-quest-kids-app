import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Settings for this phone (SRS §6: AsyncStorage): music and sound effects switch on and off
 * separately (GDD §12). Kept for everyone who plays on this phone.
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
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ music, sounds }) => ({ music, sounds }),
    },
  ),
);
