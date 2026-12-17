import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { levelProgress } from '../lesson/progress';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';
import Text from './Text';

/**
 * Level badge and XP bar. With `fromXp`, the bar fills from there to `toXp`, wrapping round
 * when it passes a level (GDD §5: "XP bar filling"). `compact` is the small HUD version.
 */
export default function XpBar({
  fromXp,
  toXp,
  delay = 0,
  duration = 1000,
  color = colors.primary,
  compact = false,
}) {
  const reduceMotion = useReducedMotion();
  const start = levelProgress(fromXp ?? toXp);
  const end = levelProgress(toXp);
  const animate = !reduceMotion && fromXp != null && fromXp !== toXp;

  const fill = useSharedValue(animate ? start.fraction : end.fraction);
  const [shownLevel, setShownLevel] = useState(animate ? start.level : end.level);

  useEffect(() => {
    if (!animate) {
      fill.set(end.fraction);
      return undefined;
    }
    // One segment per level crossed: fill to the end, start the next level empty, ... then
    // fill to where the new total sits.
    const levels = end.level - start.level;
    const distance = levels + end.fraction - start.fraction;
    const msPer = (amount) => Math.max(150, (duration * amount) / Math.max(distance, 0.01));
    const steps = [];
    const timers = [];
    let elapsed = delay;
    let from = start.fraction;
    for (let level = start.level; level < end.level; level += 1) {
      steps.push(withTiming(1, { duration: msPer(1 - from) }), withTiming(0, { duration: 0 }));
      elapsed += msPer(1 - from);
      const next = level + 1;
      timers.push(setTimeout(() => setShownLevel(next), elapsed));
      from = 0;
    }
    steps.push(withTiming(end.fraction, { duration: msPer(end.fraction - from) }));
    fill.set(start.fraction);
    fill.set(withDelay(delay, steps.length > 1 ? withSequence(...steps) : steps[0]));
    return () => timers.forEach(clearTimeout);
  }, [animate, delay, duration, end.fraction, end.level, fill, start.fraction, start.level]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));

  return (
    <View
      style={[styles.row, compact && styles.rowCompact]}
      accessible
      accessibilityLabel={`${strings.rewards.level(end.level)}, ${end.xpIntoLevel} of ${end.xpForNextLevel} XP`}
    >
      <View style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: color }]}>
        <Text variant={compact ? 'caption' : 'bodyStrong'} color="textOnPrimary">
          {strings.rewards.level(animate ? shownLevel : end.level)}
        </Text>
      </View>
      <View style={[styles.track, compact && styles.trackCompact]}>
        <Animated.View style={[styles.fill, { backgroundColor: color }, fillStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowCompact: {
    gap: spacing.sm,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  badgeCompact: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  track: {
    flex: 1,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  trackCompact: {
    height: 10,
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
});
