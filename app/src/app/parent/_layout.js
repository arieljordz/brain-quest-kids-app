import { Stack } from 'expo-router';
import strings from '../../strings';
import { colors } from '../../theme';

// Parent area. Phase 1.4 puts the parental gate in front of it.
export default function ParentLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: strings.parent.home }} />
      <Stack.Screen name="child/[id]" options={{ title: strings.parent.report }} />
      <Stack.Screen name="account" options={{ title: strings.parent.account }} />
    </Stack>
  );
}
