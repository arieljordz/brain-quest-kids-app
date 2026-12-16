import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from './Avatar';
import Text from './Text';
import { useChildren } from '../api/children';
import { useSessionStore } from '../stores/sessionStore';
import { colors, radius, spacing } from '../theme';

/**
 * Top bar in the child area: who's playing, level, XP and coins.
 * Stats come from GET /children; they start changing when rewards arrive in Phase 2.4.
 */
export default function Hud() {
  const insets = useSafeAreaInsets();
  const child = useSessionStore((s) => s.activeChild);
  const { data: children } = useChildren();
  const stats = children?.find((c) => c.id === child?.id)?.stats;
  const level = stats?.level ?? 1;
  const xp = stats?.xp ?? 0;
  const coins = stats?.coins ?? 0;

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.player}>
        <Avatar avatarId={child?.avatarId} size={44} style={styles.avatar} />
        <View>
          <Text variant="bodyStrong">{child?.displayName ?? 'Quester'}</Text>
          <Text variant="caption" color="textMuted">
            Level {level} · {xp} XP
          </Text>
        </View>
      </View>
      <View style={styles.coins} accessibilityLabel={`${coins} coins`}>
        <Text variant="bodyStrong">🪙 {coins}</Text>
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
    borderWidth: 2,
  },
  coins: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
