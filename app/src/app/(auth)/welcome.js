import { StyleSheet, View } from 'react-native';
import { Button, Screen, Text } from '../../components';
import strings from '../../strings';
import { colors, spacing } from '../../theme';

// A1 Welcome. Final art comes with the asset work; the layout is real.
export default function Welcome() {
  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.crystal} accessibilityElementsHidden importantForAccessibility="no">
          💎
        </Text>
        <Text variant="display" align="center">
          {strings.appName}
        </Text>
        <Text variant="body" color="textMuted" align="center">
          {strings.tagline}
        </Text>
      </View>

      <View style={styles.actions}>
        <Text variant="caption" color="textMuted" align="center">
          {strings.auth.forParents}
        </Text>
        <Button title={strings.auth.createAccount} href="/sign-up" />
        <Button title={strings.auth.logIn} href="/log-in" variant="secondary" />
        {__DEV__ ? (
          <Button
            title="🛠 Dev tools: all screens"
            href="/dev/playground"
            variant="ghost"
            size="compact"
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  crystal: {
    fontSize: 96,
    lineHeight: 112,
    textShadowColor: colors.accent,
    textShadowRadius: 24,
  },
  actions: {
    gap: spacing.md,
  },
});
