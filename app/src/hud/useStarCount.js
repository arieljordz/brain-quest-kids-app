import { useEffect } from 'react';
import { useIsFocused } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { create } from 'zustand';
import { countUpSteps } from './logic';

const START_DELAY = 450; // after the screen has slid in
const STEP_MS = 130;

// Every screen has its own HUD, so the total last shown is shared: new stars count up once, on the
// first screen the child comes back to. Not saved: opening the app shows the total as it is.
const useShownStars = create(() => ({ shown: null }));
const show = (shown) => useShownStars.setState({ shown });

/** The star total to show now, counting up to `total`. `onGain` runs as the count starts. */
export function useStarCount(total, onGain) {
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const shown = useShownStars((s) => s.shown);

  useEffect(() => {
    if (!focused) return undefined;
    const steps = reduceMotion ? [] : countUpSteps(useShownStars.getState().shown, total);
    if (!steps.length) {
      show(total);
      return undefined;
    }
    const timers = steps.map((value, i) =>
      setTimeout(
        () => {
          if (i === 0) onGain();
          show(value);
        },
        START_DELAY + i * STEP_MS,
      ),
    );
    // Leaving halfway: the next screen shows the full total.
    return () => {
      timers.forEach(clearTimeout);
      show(total);
    };
  }, [focused, reduceMotion, total, onGain]);

  return shown ?? total;
}
