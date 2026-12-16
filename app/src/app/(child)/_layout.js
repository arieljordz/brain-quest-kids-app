import { Stack } from 'expo-router';
import { Hud } from '../../components';
import { colors } from '../../theme';

// Child area: every screen shows the HUD, except during a lesson (focus on learning).
// Phase 1.4 redirects to /profiles here if no child is active.
export default function ChildLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <Hud />,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="lesson/[lessonId]/index" options={{ headerShown: false }} />
      <Stack.Screen
        name="lesson/[lessonId]/play"
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="lesson/[lessonId]/results"
        options={{ headerShown: false, gestureEnabled: false }}
      />
    </Stack>
  );
}
