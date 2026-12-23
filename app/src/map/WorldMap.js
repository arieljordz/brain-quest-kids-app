import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { AVAILABLE, COMPLETED, currentNodeIndex, nodeStates } from './rules';
import CrystalDisc from '../art/CrystalDisc';
import { Avatar, Text } from '../components';
import SceneMap from '../scenery/SceneMap';
import { nameShift } from '../scenery/logic';
import strings from '../strings';
import { colors, radius, spacing, touch } from '../theme';
import { playSound } from '../audio';

const NODE = 76; // crystal diameter
const SPACING = 150; // map height per node
const PAD_X = NODE / 2 + spacing.lg;
const PAD_Y = NODE + spacing.xxl;
const DOT_GAP = 22;
const LOCKED_DOT = '#CFCAD9';

const t = strings.map;

/**
 * A world's adventure map (GDD §5): crystal nodes along a dotted path, placed by the x/y in the
 * world's JSON (0–1, top-left to bottom-right; the path starts at the bottom). Finished crystals
 * are lit with their stars, the next one glows, the rest are locked. The player's avatar stands on
 * the next crystal to play and walks there when a new one unlocks.
 *
 * - `nodes`: `[{ id, x, y, title }]` in map order.
 * - `bestStars`: lesson id → best stars for the player.
 * - `scenery`, `time`: the world drawn as a real place (scenery/index.js) and its time of day. A
 *   world without scenery gets the plain map: `decor` emoji and a dotted path.
 */
export default function WorldMap({
  nodes,
  bestStars,
  color,
  decor = [],
  scenery,
  time,
  avatarId,
  onOpen,
}) {
  const [size, setSize] = useState(null);
  const [lockedTap, setLockedTap] = useState(null);
  const scroll = useRef(null);

  const states = useMemo(
    () =>
      nodeStates(
        nodes.map((n) => n.id),
        bestStars,
      ),
    [nodes, bestStars],
  );
  const current = currentNodeIndex(states);

  const height = size ? Math.max(size.height, nodes.length * SPACING + PAD_Y) : 0;
  const points = useMemo(
    () =>
      size
        ? nodes.map((n) => ({
            left: PAD_X + n.x * (size.width - 2 * PAD_X),
            top: PAD_Y + n.y * (height - 2 * PAD_Y),
          }))
        : [],
    [nodes, size, height],
  );

  // Bring the avatar's crystal into view: at once when the map opens, smoothly after an unlock.
  const shown = useRef(false);
  useEffect(() => {
    const p = points[current];
    if (!p || !size) return;
    const y = Math.max(0, p.top - size.height / 2);
    scroll.current?.scrollTo({ y, animated: shown.current });
    shown.current = true;
  }, [current, points, size]);

  // The "light crystal N first" note goes away by itself.
  useEffect(() => {
    if (lockedTap == null) return undefined;
    const timer = setTimeout(() => setLockedTap(null), 2500);
    return () => clearTimeout(timer);
  }, [lockedTap]);

  return (
    <View
      style={styles.fill}
      onLayout={(e) => {
        const { width, height: h } = e.nativeEvent.layout;
        if (!size || size.width !== width || size.height !== h) setSize({ width, height: h });
      }}
    >
      {size ? (
        <ScrollView ref={scroll} contentContainerStyle={{ height }} showsVerticalScrollIndicator>
          {scenery ? (
            <SceneMap
              scenery={scenery}
              time={time}
              width={size.width}
              height={height}
              points={points}
              current={current}
            />
          ) : (
            <>
              <Decorations decor={decor} width={size.width} height={height} />
              <Path points={points} states={states} color={color} />
            </>
          )}
          {nodes.map((node, i) => (
            <Node
              key={node.id}
              index={i}
              node={node}
              state={states[i]}
              point={points[i]}
              color={color}
              raised={Boolean(scenery)}
              shift={
                scenery && i === current + 1 ? nameShift(points[i], points[current], size.width) : 0
              }
              onPress={() =>
                states[i].state === 'locked'
                  ? setLockedTap(current + 1)
                  : onOpen?.(node.id, states[i])
              }
            />
          ))}
          {points[current] ? <Marker point={points[current]} avatarId={avatarId} /> : null}
        </ScrollView>
      ) : null}

      {lockedTap != null ? (
        <View style={styles.note} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text variant="bodyStrong" align="center">
            🔒 {t.lightFirst(lockedTap)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Stepping-stone dots between crystals: coloured up to the next crystal, grey after it. */
function Path({ points, states, color }) {
  const dots = [];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const steps = Math.max(1, Math.floor(Math.hypot(b.left - a.left, b.top - a.top) / DOT_GAP));
    const open = states[i].state !== 'locked';
    for (let s = 1; s < steps; s += 1) {
      const f = s / steps;
      // Skip the dots hidden under the crystals.
      const left = a.left + (b.left - a.left) * f;
      const top = a.top + (b.top - a.top) * f;
      if (Math.hypot(left - a.left, top - a.top) < NODE / 2 + 4) continue;
      if (Math.hypot(left - b.left, top - b.top) < NODE / 2 + 4) continue;
      dots.push(
        <View
          key={`${i}-${s}`}
          style={[
            styles.dot,
            { left: left - 5, top: top - 5, backgroundColor: open ? color : LOCKED_DOT },
          ]}
        />,
      );
    }
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {dots}
    </View>
  );
}

/** `raised`: a 3D disc, with its stars and name on solid labels that stand out from scenery. */
function Node({ index, node, state, point, color, raised, shift, onPress }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);
  const shake = useSharedValue(0);
  const glowing = state.state === AVAILABLE;
  const lit = state.state === COMPLETED;
  const locked = !glowing && !lit;

  // The crystal to play next breathes gently.
  useEffect(() => {
    if (!glowing || reduceMotion) {
      pulse.set(1);
      return;
    }
    pulse.set(
      withRepeat(
        withSequence(withTiming(1.08, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1,
      ),
    );
  }, [glowing, reduceMotion, pulse]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.get() }, { translateX: shake.get() }],
  }));

  const label = [
    t.crystal(index + 1, node.title),
    lit ? t.stars(state.stars) : glowing ? t.readyToPlay : t.locked,
  ].join(', ');

  return (
    <View
      style={[styles.nodeWrap, { left: point.left - 70, top: point.top - NODE / 2 }]}
      pointerEvents="box-none"
    >
      <Pressable
        onPress={() => {
          playSound(locked ? 'wrong' : 'tap');
          if (locked && !reduceMotion) {
            shake.set(
              withSequence(
                withTiming(-8, { duration: 50 }),
                withTiming(8, { duration: 80 }),
                withTiming(0, { duration: 60 }),
              ),
            );
          }
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: locked }}
        hitSlop={(touch.child - 64) / 2}
      >
        <Animated.View
          style={[
            raised ? styles.nodeRaised : styles.node,
            !raised && lit && { backgroundColor: color, borderColor: colors.accent },
            !raised &&
              glowing && {
                backgroundColor: colors.surface,
                borderColor: color,
                shadowColor: color,
              },
            !raised && locked && styles.nodeLocked,
            style,
          ]}
        >
          {raised ? (
            <View style={styles.disc}>
              <CrystalDisc
                look={lit ? 'lit' : glowing ? 'next' : 'locked'}
                color={color}
                size={NODE}
              />
            </View>
          ) : (
            <Text style={[styles.nodeIcon, locked && styles.dim]}>{locked ? '🔒' : '💎'}</Text>
          )}
          <View style={[styles.number, { backgroundColor: locked ? colors.textMuted : color }]}>
            <Text variant="caption" color="textOnPrimary">
              {index + 1}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
      {lit ? (
        <Text
          style={[styles.stars, raised && styles.starsRaised]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        >
          {[1, 2, 3].map((n) => (
            <Text key={n} style={n > state.stars && styles.starOff}>
              ⭐
            </Text>
          ))}
        </Text>
      ) : null}
      <View
        style={[
          styles.title,
          raised && styles.titleRaised,
          raised && lit && styles.titleLit,
          { left: shift },
        ]}
        pointerEvents="none"
      >
        <Text
          variant="caption"
          align="center"
          numberOfLines={2}
          color={locked ? 'textMuted' : 'text'}
        >
          {node.title}
        </Text>
      </View>
    </View>
  );
}

/** The player's avatar above the current crystal. It walks to a new crystal when one unlocks. */
function Marker({ point, avatarId }) {
  const reduceMotion = useReducedMotion();
  const left = useSharedValue(point.left);
  const top = useSharedValue(point.top);
  const hop = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      left.set(point.left);
      top.set(point.top);
      return;
    }
    left.set(withTiming(point.left, { duration: 900 }));
    top.set(withTiming(point.top, { duration: 900 }));
    hop.set(withSequence(withTiming(-14, { duration: 450 }), withSpring(0, { damping: 8 })));
  }, [point.left, point.top, reduceMotion, left, top, hop]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: left.get() - 26 },
      { translateY: top.get() - NODE / 2 - 58 + hop.get() },
    ],
  }));

  return (
    <Animated.View style={[styles.marker, style]} pointerEvents="none">
      <Avatar avatarId={avatarId} size={52} ringColor={colors.surface} />
      <View style={styles.markerTip} />
    </Animated.View>
  );
}

/** Scenery scattered over the map, the same every time for a given world. */
function Decorations({ decor, width, height }) {
  const spots = useMemo(() => sceneryPlaces(Math.round(height / 90)), [height]);
  if (!decor.length) return null;
  const items = spots.map(({ side, offset }, i) => (
    <Text key={i} style={[styles.decor, { left: side * width - 14, top: (i + offset) * 90 }]}>
      {decor[i % decor.length]}
    </Text>
  ));
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {items}
    </View>
  );
}

/** Fixed pseudo-random spots for scenery: near the left or right edge, away from the path. */
function sceneryPlaces(count) {
  let seed = 7;
  const next = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  return Array.from({ length: count }, () => ({
    side: next() < 0.5 ? next() * 0.18 : 0.82 + next() * 0.15,
    offset: next(),
  }));
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  dot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  nodeWrap: {
    position: 'absolute',
    width: 140,
    alignItems: 'center',
  },
  node: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    borderWidth: 4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  nodeRaised: {
    width: NODE,
    height: NODE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  nodeLocked: {
    backgroundColor: '#E4E0EC',
    borderColor: '#CFCAD9',
    shadowOpacity: 0,
    elevation: 0,
  },
  nodeIcon: {
    fontSize: 34,
    lineHeight: 42,
  },
  dim: {
    opacity: 0.6,
  },
  number: {
    position: 'absolute',
    bottom: -6,
    right: -6,
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  stars: {
    marginTop: spacing.xs,
    fontSize: 16,
    lineHeight: 20,
  },
  starsRaised: {
    marginTop: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  starOff: {
    opacity: 0.25,
  },
  title: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  titleRaised: {
    marginTop: 10, // clear of the disc's thick edge
    backgroundColor: colors.surface,
  },
  titleLit: {
    marginTop: 2, // under the stars, and short of the next crystal
  },
  marker: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    zIndex: 10,
    elevation: 10,
  },
  markerTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.surface,
  },
  decor: {
    position: 'absolute',
    fontSize: 28,
    lineHeight: 34,
    opacity: 0.5,
  },
  note: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
});
