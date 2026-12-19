import { createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Storage from 'expo-sqlite/kv-store';

/**
 * Where the stores save, on this phone only (SRS §6): a key-value table in SQLite. The game needs
 * nothing else to play, so it works fully offline.
 */
export const storage = createJSONStorage(() => Storage);

const FRESH_START = 'bq.freshStart';

/**
 * Everyone starts fresh in the simplified game (Phase 6.0a): progress, accounts and settings that
 * older versions saved (in AsyncStorage) are cleared once, on the first launch of this version.
 * Runs before the stores read their data.
 */
export async function clearOldDataOnce() {
  if (await Storage.getItem(FRESH_START)) return;
  await AsyncStorage.clear().catch(() => {});
  await Storage.setItem(FRESH_START, '1');
}
