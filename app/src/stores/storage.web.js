import { createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The web preview (development only) saves in the browser's localStorage: SQLite in the browser
 * needs extra set-up the preview doesn't use. The phone build uses storage.js.
 */
export const storage = createJSONStorage(() => AsyncStorage);

/** Nothing older to clear in the web preview. */
export async function clearOldDataOnce() {}
