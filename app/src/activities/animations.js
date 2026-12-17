import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

/**
 * Feedback motion for a piece of an activity: a gentle shake each time `shakeKey` changes to a
 * new truthy value (a wrong try), and a happy bounce when `bounce` turns true. Nothing moves if
 * the device asks for reduced motion.
 */
export function useFeedbackMotion({ shakeKey, bounce }) {
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion || !shakeKey) return;
    x.set(
      withSequence(
        withTiming(-10, { duration: 60 }),
        withTiming(10, { duration: 80 }),
        withTiming(-6, { duration: 80 }),
        withTiming(6, { duration: 80 }),
        withTiming(0, { duration: 60 }),
      ),
    );
  }, [shakeKey, reduceMotion, x]);

  useEffect(() => {
    if (reduceMotion || !bounce) return;
    scale.set(withSequence(withSpring(1.08, { damping: 6 }), withSpring(1, { damping: 10 })));
  }, [bounce, reduceMotion, scale]);

  return useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { scale: scale.get() }],
  }));
}
