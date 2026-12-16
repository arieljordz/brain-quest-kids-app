import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from './Text';
import { useSessionStore } from '../stores/sessionStore';
import { colors, radius, spacing } from '../theme';

/**
 * Top bar in the child area: who's playing, level, XP and coins.
 * Numbers are placeholders until Phase 2.4 (rewards) connects real player stats.
 */
export default function Hud() {
  const insets = useSafeAreaInsets();
  const child = useSessionStore((s) => s.activeChild);

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.player}>
        <View style={styles.avatar}>
          <Text variant="heading">{child?.emoji ?? '🙂'}</Text>
        </View>
        <View>
          <Text variant="bodyStrong">{child?.displayName ?? 'Quester'}</Text>
          <Text variant="caption" color="textMuted">
            Level 1 · 0 XP
          </Text>
        </View>
      </View>
      <View style={styles.coins} accessibilityLabel="0 coins">
        <Text variant="bodyStrong">🪙 0</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coins: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
