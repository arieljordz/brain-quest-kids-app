import { Redirect, Stack } from 'expo-router';
import { Hud } from '../../components';
import { useSessionStore } from '../../stores/sessionStore';
import { colors } from '../../theme';

// Child area: every screen shows the HUD, except during a lesson (focus on learning).
// Without an active child (e.g. after a restart) it goes back to "Who's playing?".
export default function ChildLayout() {
  const activeChild = useSessionStore((s) => s.activeChild);
  if (!activeChild) return <Redirect href="/profiles" />;

  return (
    <Stack
      screenOptions={{
        header: () => <Hud />,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="lesson/[lessonId]/index" options={{ headerShown: false }} />
      <Stack.Screen
        name="lesson/[lessonId]/play"
        options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
      />
      <Stack.Screen
        name="lesson/[lessonId]/results"
        options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
      />
      <Stack.Screen
        name="lesson/[lessonId]/rewards"
        options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
      />
    </Stack>
  );
}
