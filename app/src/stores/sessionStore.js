import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Who is playing on this device.
 * - activeChild: the child in the game right now (memory only).
 * - lastChildId: the last child who played, saved on the device (SRS §6) so "Who's playing?"
 *   can preselect them after the app restarts.
 */
export const useSessionStore = create(
  persist(
    (set) => ({
      activeChild: null, // { id, displayName, avatarId }
      lastChildId: null,
      setActiveChild: (child) => set({ activeChild: child, lastChildId: child.id }),
      // "Switch player": leave the child area but remember who played last.
      clearActiveChild: () => set({ activeChild: null }),
      // A child was deleted: forget them if they were active or last.
      forgetChild: (childId) =>
        set((s) => ({
          activeChild: s.activeChild?.id === childId ? null : s.activeChild,
          lastChildId: s.lastChildId === childId ? null : s.lastChildId,
        })),
      // Logout: forget everything.
      reset: () => set({ activeChild: null, lastChildId: null }),
    }),
    {
      name: 'bq.session',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ lastChildId: s.lastChildId }),
    },
  ),
);
