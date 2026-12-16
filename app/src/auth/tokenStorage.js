import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Keeps the parent's session on the device (SRS §6): tokens and the public parent fields,
 * in SecureStore (iOS Keychain / Android Keystore).
 *
 * SecureStore doesn't exist on web, so the web preview (development only) falls back to
 * localStorage. The web build is not a supported product target.
 */
const KEYS = {
  accessToken: 'bq.accessToken',
  refreshToken: 'bq.refreshToken',
  parent: 'bq.parent',
};

const isWeb = Platform.OS === 'web';

const store = {
  get: (key) =>
    isWeb
      ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null)
      : SecureStore.getItemAsync(key),
  set: (key, value) =>
    isWeb
      ? Promise.resolve(globalThis.localStorage?.setItem(key, value))
      : SecureStore.setItemAsync(key, value),
  remove: (key) =>
    isWeb
      ? Promise.resolve(globalThis.localStorage?.removeItem(key))
      : SecureStore.deleteItemAsync(key),
};

/** Returns { accessToken, refreshToken, parent } or null if nothing (or something broken) is stored. */
export async function loadSession() {
  try {
    const [accessToken, refreshToken, parentJson] = await Promise.all([
      store.get(KEYS.accessToken),
      store.get(KEYS.refreshToken),
      store.get(KEYS.parent),
    ]);
    if (!refreshToken) return null;
    return { accessToken, refreshToken, parent: parentJson ? JSON.parse(parentJson) : null };
  } catch {
    return null;
  }
}

export async function saveSession({ accessToken, refreshToken, parent }) {
  await Promise.all([
    store.set(KEYS.accessToken, accessToken),
    store.set(KEYS.refreshToken, refreshToken),
    parent ? store.set(KEYS.parent, JSON.stringify(parent)) : Promise.resolve(),
  ]);
}

export async function clearSession() {
  await Promise.all(Object.values(KEYS).map((key) => store.remove(key).catch(() => {})));
}
