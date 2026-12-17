import { Stack } from 'expo-router';
import { colors } from '../../theme';

// Welcome is the group's first screen. Without this, sending a logged-out user to "(auth)" (after
// logging out or when the session expires) opens the alphabetically first screen, Log in.
export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        headerTitle: '',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
    </Stack>
  );
}
