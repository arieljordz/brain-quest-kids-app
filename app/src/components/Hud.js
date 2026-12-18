import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { statsOf } from '../lesson/progress';
import { useChildProgress, useEquipped } from '../stores/progressStore';
import { useSessionStore } from '../stores/sessionStore';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';
import Avatar from './Avatar';
import Text from './Text';
import XpBar from './XpBar';

/**
 * Top bar in the child area: who's playing, their level and XP bar, coins and total stars.
 * Stats come from this device (progressStore) until progress syncs with the server in 3.4.
 */
export default function Hud() {
  const insets = useSafeAreaInsets();
  const child = useSessionStore((s) => s.activeChild);
  const stats = statsOf(useChildProgress(child?.id));
  const equipped = useEquipped(child?.id);

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      <Avatar avatarId={child?.avatarId} equipped={equipped} size={44} style={styles.avatar} />
      <View style={styles.player}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {child?.displayName ?? 'Quester'}
        </Text>
        <XpBar toXp={stats.xp} compact />
      </View>
      <View style={styles.counters}>
        <View
          style={styles.pill}
          accessible
          accessibilityLabel={strings.rewards.totalStars(stats.totalStars)}
        >
          <Text variant="bodyStrong">⭐ {stats.totalStars}</Text>
        </View>
        <View
          style={styles.pill}
          accessible
          accessibilityLabel={strings.rewards.coinsLabel(stats.coins)}
        >
          <Text variant="bodyStrong">🪙 {stats.coins}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    borderWidth: 2,
  },
  player: {
    flex: 1,
    gap: 2,
  },
  counters: {
    gap: spacing.xs,
    alignItems: 'flex-end',
  },
  pill: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
  },
});
