import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Placeholder, Screen, Text } from '../../components';
import { logOut } from '../../auth/session';
import { useAuthStore } from '../../stores/authStore';
import strings from '../../strings';
import { spacing } from '../../theme';

// P3 Account settings
export default function Account() {
  const parent = useAuthStore((s) => s.parent);
  const [busy, setBusy] = useState(false);

  // Ends the session on the server and wipes it from this device; the route guards then show
  // the welcome screen.
  const onLogOut = async () => {
    setBusy(true);
    await logOut();
  };

  return (
    <Screen scroll edges={['bottom']}>
      {parent ? (
        <Card>
          <View style={styles.who}>
            <Text variant="caption" color="textMuted">
              {strings.parent.loggedInAs}
            </Text>
            <Text variant="heading">{parent.name}</Text>
            <Text variant="body" color="textMuted">
              {parent.email}
            </Text>
          </View>
        </Card>
      ) : null}
      <Placeholder
        id="P3"
        title="Account settings"
        phase="4.4 / 5.2"
        note={'Change name and password, export data, delete account, privacy policy and terms.'}
      />
      <Button
        title={busy ? strings.parent.loggingOut : strings.parent.logOut}
        onPress={onLogOut}
        disabled={busy}
        variant="secondary"
        size="compact"
      />
      {__DEV__ ? (
        <Button
          title="🛠 Dev tools: all screens"
          href="/dev/playground"
          variant="ghost"
          size="compact"
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { gap: spacing.xs },
});
