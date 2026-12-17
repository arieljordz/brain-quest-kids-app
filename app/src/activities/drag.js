// Drag-and-drop building blocks for drag_drop activities.
//
// The finger is tracked on the UI thread (Gesture Handler + Reanimated), so dragging stays smooth
// even when JavaScript is busy. Only the drop is sent to JavaScript, which asks the drop zones
// where they are on screen and decides what happens.
import { useCallback, useRef } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Keeps track of drop zones. `zoneRef(id)` goes on a zone's View; `findZone(x, y)` resolves to the
 * ID of the zone under that point (screen coordinates), or null. Zones are measured at drop time,
 * so scrolling and layout changes don't matter.
 */
export function useDropZones() {
  const zones = useRef(new Map());
  const refs = useRef(new Map());

  const zoneRef = useCallback((id) => {
    if (!refs.current.has(id)) {
      refs.current.set(id, (node) => {
        if (node) zones.current.set(id, node);
        else zones.current.delete(id);
      });
    }
    return refs.current.get(id);
  }, []);

  const findZone = useCallback(async (x, y) => {
    const rects = await Promise.all(
      [...zones.current].map(
        ([id, node]) =>
          new Promise((resolve) => {
            if (!node?.measureInWindow) return resolve(null);
            node.measureInWindow((left, top, width, height) =>
              resolve({ id, left, top, width, height }),
            );
          }),
      ),
    );
    const hit = rects.find(
      (r) => r && x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height,
    );
    return hit?.id ?? null;
  }, []);

  return { zoneRef, findZone };
}

const SPRING = { damping: 18, stiffness: 220 };

/**
 * A piece the child can drag or tap.
 *   onDrop(x, y) → true (or a promise of true) if the piece was accepted where it landed;
 *                  otherwise it springs back to where it started.
 *   onTap()      → for tapping instead of dragging (accessibility, and small hands).
 */
export function Draggable({ onDrop, onTap, disabled = false, style, children, ...a11y }) {
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const lifted = useSharedValue(0);

  const settle = useCallback(
    (accepted) => {
      lifted.set(withTiming(0, { duration: 120 }));
      if (accepted || reduceMotion) {
        x.set(0);
        y.set(0);
      } else {
        x.set(withSpring(0, SPRING));
        y.set(withSpring(0, SPRING));
      }
    },
    [lifted, reduceMotion, x, y],
  );

  const release = useCallback(
    async (absX, absY, canceled) => {
      if (canceled) return settle(false);
      try {
        settle(Boolean(await onDrop?.(absX, absY)));
      } catch {
        settle(false);
      }
    },
    [onDrop, settle],
  );

  const pan = usePanGesture({
    enabled: !disabled,
    minDistance: 6,
    onActivate: () => {
      'worklet';
      lifted.set(withTiming(1, { duration: 120 }));
    },
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
      y.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      scheduleOnRN(release, e.absoluteX, e.absoluteY, e.canceled);
    },
  });

  const tap = useTapGesture({
    enabled: !disabled && Boolean(onTap),
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled && onTap) scheduleOnRN(onTap);
    },
  });

  const gesture = useCompetingGestures(pan, tap);

  const animated = useAnimatedStyle(() => ({
    zIndex: lifted.get() > 0 ? 100 : 0,
    elevation: lifted.get() > 0 ? 12 : 0,
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { scale: 1 + lifted.get() * 0.12 },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityActions={onTap ? [{ name: 'activate' }] : undefined}
        onAccessibilityAction={onTap ? () => onTap() : undefined}
        style={[style, animated]}
        {...a11y}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
