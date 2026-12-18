import { useEffect } from 'react';
import { AppState } from 'react-native';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '../api/queryClient';
import { useAudioSetup } from '../audio';
import { noteAppActive } from '../lesson/breakNudge';
import { restoreSession } from '../auth/session';
import { useAuthStore } from '../stores/authStore';
import { startResultSync } from '../sync';
import { colors } from '../theme';

// Keep the splash screen up until we know whether a parent is logged in.
SplashScreen.preventAutoHideAsync();

// Root of the app: global providers, session restore and route guards (SRS §3.3).
// Logged out: only the auth screens. Logged in: profiles, the child area and the parent area.
// When the session starts or ends, `redirectTo` swaps the screen that is no longer allowed for
// the other side: auth screens → profiles after logging in, everything else → welcome after
// logging out (or when the session expires).
export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const signedIn = status === 'signedIn';
  useAudioSetup();

  // Time away from the app counts toward a break (lesson/breakNudge.js).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => noteAppActive(state === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    restoreSession().catch(() => useAuthStore.getState().setSignedOut());
  }, []);

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hide();
  }, [status]);

  // While a parent is logged in, keep sending finished lessons the server hasn't got yet.
  useEffect(() => (signedIn ? startResultSync() : undefined), [signedIn]);

  return (
    // Gesture Handler must wrap the app for drag-and-drop activities (Phase 2.2).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Protected guard={!signedIn} redirectTo="profiles">
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={signedIn} redirectTo="(auth)">
              <Stack.Screen name="profiles" />
              <Stack.Screen name="(child)" />
              <Stack.Screen name="parent" />
              <Stack.Screen
                name="gate"
                options={{ presentation: 'modal', gestureEnabled: false }}
              />
            </Stack.Protected>
            <Stack.Screen name="dev/playground" />
            <Stack.Screen name="dev/activity/[id]" />
            <Stack.Screen name="dev/map" />
            <Stack.Screen name="dev/quests" />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
