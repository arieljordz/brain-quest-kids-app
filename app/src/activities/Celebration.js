import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Text } from '../components';

// A burst of sparkles from the middle of the screen. With `confetti`, paper confetti also
// showers down from the top: for the big moments (3 stars, quests, badges, a new level).
const SPARKS = ['⭐', '✨', '🌟', '🎉', '⭐', '✨', '🌟', '💫', '⭐', '✨'];
const DISTANCE = 140;

/** Plays once when mounted. Draws nothing if the device asks for reduced motion. */
export default function Celebration({ confetti = false }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.layer]}
      accessibilityElementsHidden
    >
      {confetti ? <Confetti /> : null}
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

const CONFETTI_COLORS = ['#6C4CE0', '#FFB703', '#2BB3A3', '#E5484D', '#3F9B4A', '#3F7FD6'];
const PIECES = 36;

/** Paper confetti falling and fluttering from the top of the screen, once. */
function Confetti() {
  const { width, height } = useWindowDimensions();
  // Fixed per piece (no randomness while rendering): spread across the width, staggered.
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const r = (n) => ((i * 9301 + n * 49297) % 233280) / 233280;
    return {
      x: r(1) * width,
      delay: r(2) * 500,
      duration: 1800 + r(3) * 900,
      drift: (r(4) - 0.5) * 120,
      spin: (r(5) > 0.5 ? 1 : -1) * (360 + r(6) * 360),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      w: 8 + r(7) * 6,
    };
  });
  return (
    <View style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Piece key={i} {...p} fall={height + 40} />
      ))}
    </View>
  );
}

function Piece({ x, delay, duration, drift, spin, color, w, fall }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) })));
  }, [t, delay, duration]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      opacity: p > 0.85 ? (1 - p) / 0.15 : 1,
      transform: [
        { translateX: x + Math.sin(p * Math.PI * 3) * 18 + drift * p },
        { translateY: -30 + fall * p },
        { rotate: `${spin * p}deg` },
        { rotateX: `${p * 720}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.piece, { width: w, height: w * 0.5, backgroundColor: color }, style]}
    />
  );
}

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderRadius: 2,
  },
  layer: {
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
