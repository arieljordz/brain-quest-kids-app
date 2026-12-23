import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Star from '../art/Star';
import { playSound } from '../audio';
import { useStarCount } from '../hud/useStarCount';
import { statsOf } from '../lesson/progress';
import { usePlayerStore } from '../stores/playerStore';
import { useProgress } from '../stores/progressStore';
import strings from '../strings';
import { colors, radius, spacing, touch } from '../theme';
import { shade } from '../theme/shade';
import Avatar from './Avatar';
import Gradient from './Gradient';
import Raised from './Raised';
import Text from './Text';
import XpBar from './XpBar';

const BACK_SIZE = 44;
const MEDALLION = 48;

/**
 * Top bar in the game: the player's avatar and name, their level and XP bar, and total stars, as
 * raised pieces on a violet bar (Phase 6.8).
 * `showBack` adds a ← button at the left, for phones and tablets without a Back button (Phase 6.6).
 */
export default function Hud({ showBack = false }) {
  const insets = useSafeAreaInsets();
  const { name, avatarId } = usePlayerStore();
  const stats = statsOf(useProgress());

  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      <Gradient from={colors.hudTop} to={colors.hudBottom} />
      {showBack ? <BackButton /> : null}
      <Raised
        color={colors.gold}
        light={colors.goldLight}
        edge={colors.goldEdge}
        faceStyle={styles.medallion}
      >
        <Avatar avatarId={avatarId} size={MEDALLION - 8} />
      </Raised>
      <View style={styles.player}>
        <Text variant="bodyStrong" color="textOnPrimary" numberOfLines={1}>
          {name}
        </Text>
        <XpBar toXp={stats.xp} compact />
      </View>
      <StarCounter total={stats.totalStars} />
    </View>
  );
}

/** Total stars in a well sunk into the bar. The star pops as new ones are counted in. */
function StarCounter({ total }) {
  const scale = useSharedValue(1);
  const pop = useCallback(() => {
    scale.set(
      withSequence(
        withTiming(1.4, { duration: 160 }),
        withSpring(1, { damping: 7, stiffness: 180 }),
      ),
    );
  }, [scale]);
  const shown = useStarCount(total, pop);
  const starStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={styles.stars} accessible accessibilityLabel={strings.rewards.totalStars(total)}>
      <Animated.View style={starStyle}>
        <Star size={28} />
      </Animated.View>
      <Text variant="bodyStrong" color="textOnPrimary">
        {shown}
      </Text>
    </View>
  );
}

/** Goes to the screen the child came from, or to Worlds when there is none (after a restart). */
function BackButton() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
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
      style={({ pressed }) => pressed && reduceMotion && styles.backPressed}
    >
      {({ pressed }) => (
        <Raised
          color="#DDD3FF"
          light={colors.surface}
          edge={colors.hudEdge}
          pressed={pressed && !reduceMotion}
          faceStyle={styles.back}
        >
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path
              d="M19 12H5M11 5l-7 7 7 7"
              stroke={colors.primaryDark}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </Raised>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: 6,
    backgroundColor: colors.primary,
    borderBottomWidth: 6,
    borderBottomColor: colors.hudEdge,
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
  },
  backPressed: {
    opacity: 0.6,
  },
  medallion: {
    width: MEDALLION,
    height: MEDALLION,
  },
  player: {
    flex: 1,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryDark,
    borderTopWidth: 2,
    borderTopColor: shade(colors.hudEdge, -0.2),
  },
});
