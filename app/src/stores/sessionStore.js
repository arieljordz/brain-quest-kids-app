import { create } from 'zustand';

/**
 * Who is playing on this device right now.
 * Phase 1.4 persists the active child ID on the device and loads real profiles from the API.
 */
export const useSessionStore = create((set) => ({
  activeChild: null, // { id, displayName, avatarId, emoji }
  setActiveChild: (child) => set({ activeChild: child }),
  clearActiveChild: () => set({ activeChild: null }),
}));
