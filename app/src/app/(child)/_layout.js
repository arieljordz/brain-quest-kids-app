import { Stack } from 'expo-router';
import { Hud } from '../../components';
import { colors } from '../../theme';

// The game: every screen shows the HUD, except during a lesson (focus on learning). Every screen
// but Worlds, the home screen, gets a ← in it (Phase 6.6).
export default function GameLayout() {
  return (
    <Stack
      screenOptions={{
        header: ({ route }) => <Hud showBack={route.name !== 'worlds'} />,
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
