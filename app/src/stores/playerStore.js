import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { randomUUID } from 'expo-crypto';
import { AVATARS } from '../avatars';
import { DEFAULT_NAME, cleanName } from '../player';
import { storage } from './storage';

export { NAME_MAX } from '../player';

/**
 * The one player on this phone (GDD §3): a name and an avatar, changed in Settings. They never
 * leave the phone. `installId` is a random ID for this copy of the game, sent with play results so
 * results from one phone can be told apart; it says nothing about who plays.
 */
export const usePlayerStore = create(
  persist(
    (set) => ({
      name: DEFAULT_NAME,
      avatarId: AVATARS[0].id,
      installId: randomUUID(),
      setName: (name) => set({ name: cleanName(name) }),
      setAvatar: (avatarId) => set({ avatarId }),
    }),
    { name: 'bq.player', version: 1, storage },
  ),
);
