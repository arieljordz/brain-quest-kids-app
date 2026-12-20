import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { playSound } from '../audio';
import { statsOf } from '../lesson/progress';
import { usePlayerStore } from '../stores/playerStore';
import { useProgress } from '../stores/progressStore';
import strings from '../strings';
import { colors, radius, spacing, touch } from '../theme';
import Avatar from './Avatar';
import Text from './Text';
import XpBar from './XpBar';

const BACK_SIZE = 44;

/**
 * Top bar in the game: the player's avatar and name, their level and XP bar, and total stars.
 * `showBack` adds a ← button at the left, for phones and tablets without a Back button (Phase 6.6).
 */
export default function Hud({ showBack = false }) {
  const insets = useSafeAreaInsets();
  const { name, avatarId } = usePlayerStore();
  const stats = statsOf(useProgress());

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      {showBack ? <BackButton /> : null}
      <Avatar avatarId={avatarId} size={44} />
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

/** Goes to the screen the child came from, or to Worlds when there is none (after a restart). */
function BackButton() {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.game.back}
      hitSlop={(touch.child - BACK_SIZE) / 2}
      onPress={() => {
        playSound('tap');
        if (router.canGoBack()) router.back();
        else router.replace('/worlds');
      }}
      style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <Path
          d="M19 12H5M11 5l-7 7 7 7"
          stroke={colors.primary}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </Pressable>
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
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  backPressed: {
    opacity: 0.6,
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
