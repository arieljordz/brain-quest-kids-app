import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Text } from '../components';

// A burst of sparkles from the middle of the screen. Real Lottie art comes in Phase 4.5.
const SPARKS = ['⭐', '✨', '🌟', '🎉', '⭐', '✨', '🌟', '💫', '⭐', '✨'];
const DISTANCE = 140;

/** Plays once when mounted. Draws nothing if the device asks for reduced motion. */
export default function Celebration() {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={styles.layer} accessibilityElementsHidden>
      {SPARKS.map((emoji, i) => (
        <Spark key={i} emoji={emoji} angle={(i / SPARKS.length) * Math.PI * 2} delay={i * 25} />
      ))}
    </View>
  );
}

function Spark({ emoji, angle, delay }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [t, delay]);

  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      opacity: p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3,
      transform: [
        { translateX: Math.cos(angle) * DISTANCE * p },
        { translateY: Math.sin(angle) * DISTANCE * p - 30 * p },
        { scale: 0.4 + p },
      ],
    };
  });

  return (
    <Animated.View style={[styles.spark, style]}>
      <Text style={styles.emoji}>{emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spark: {
    position: 'absolute',
  },
  emoji: {
    fontSize: 30,
    lineHeight: 38,
  },
});
