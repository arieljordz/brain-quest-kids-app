import { Redirect, Stack } from 'expo-router';
import { useGateRedirect } from '../../gate/useGate';
import strings from '../../strings';
import { colors } from '../../theme';

// Parent area: behind the parental gate (SRS §8.2). The gate stays open for 5 minutes;
// once it expires the parent is asked again.
export default function ParentLayout() {
  const gateHref = useGateRedirect();
  if (gateHref) return <Redirect href={gateHref} />;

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
