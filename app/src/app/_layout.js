import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SplashScreen, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAudioSetup } from '../audio';
import { noteAppActive } from '../lesson/breakNudge';
import { usePlayerStore } from '../stores/playerStore';
import { useProgressStore } from '../stores/progressStore';
import { clearOldDataOnce } from '../stores/storage';
import { startResultSync } from '../sync';
import { startContentRefresh, useContentStore } from '../content/updates';
import { startStatsRefresh } from '../stats';
import { noteAppShown } from '../scenery3d/readings';
import { colors } from '../theme';

// Keep the splash screen up until the player's progress has been read from the phone.
SplashScreen.preventAutoHideAsync();

// Root of the app: global providers and the screens (SRS §3). There are no accounts: the app opens
// straight on "Choose a world" for the one player on this phone.
export default function RootLayout() {
  const ready = useStoresReady();
  // Light status bar icons over the violet HUD (Phase 6.8): the game's screens, except lessons.
  const [group, screen] = useSegments();
  const hasHud = group === '(child)' && screen !== 'lesson';
  useAudioSetup();

  // Time away from the app counts toward a break (lesson/breakNudge.js).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => noteAppActive(state === 'active'));
    return () => sub.remove();
  }, []);

  // Data from older versions is cleared once (Phase 6.0a: everyone starts fresh).
  useEffect(() => {
    clearOldDataOnce().catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hide();
    noteAppShown();
  }, [ready]);

  // Keep sending finished lessons the server hasn't got yet (anonymous, for statistics).
  useEffect(() => (ready ? startResultSync() : undefined), [ready]);
  useEffect(() => (ready ? startStatsRefresh() : undefined), [ready]);
  // Lessons changed on the server since this build (Phase 6.7a): quietly, never waited for.
  useEffect(() => (ready ? startContentRefresh() : undefined), [ready]);

  if (!ready) return null;

  return (
    // Gesture Handler must wrap the app for drag-and-drop activities (Phase 2.2).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={hasHud ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(child)" />
          <Stack.Screen name="dev/playground" />
          <Stack.Screen name="dev/activity/[id]" />
          <Stack.Screen name="dev/map" />
          <Stack.Screen name="dev/quests" />
          <Stack.Screen name="dev/scene-3d" />
          <Stack.Screen name="dev/map-3d" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** The stores the first screen needs read from the phone before it shows. */
const STARTUP_STORES = [usePlayerStore, useProgressStore, useContentStore];
const allHydrated = () => STARTUP_STORES.every((s) => s.persist.hasHydrated());

/** True once the player and their progress have been read from the phone. */
function useStoresReady() {
  const [ready, setReady] = useState(allHydrated);
  useEffect(() => {
    if (ready) return undefined;
    const check = () => setReady(allHydrated());
    const subs = STARTUP_STORES.map((s) => s.persist.onFinishHydration(check));
    check();
    return () => subs.forEach((unsub) => unsub());
  }, [ready]);
  return ready;
}
