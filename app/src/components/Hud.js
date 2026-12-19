import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { statsOf } from '../lesson/progress';
import { usePlayerStore } from '../stores/playerStore';
import { useProgress } from '../stores/progressStore';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';
import Avatar from './Avatar';
import Text from './Text';
import XpBar from './XpBar';

/**
 * Top bar in the game: the player's avatar and name, their level and XP bar, and total stars.
 */
export default function Hud() {
  const insets = useSafeAreaInsets();
  const { name, avatarId } = usePlayerStore();
  const stats = statsOf(useProgress());

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      <Avatar avatarId={avatarId} size={44} style={styles.avatar} />
      <View style={styles.player}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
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
