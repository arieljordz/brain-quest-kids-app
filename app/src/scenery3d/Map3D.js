import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { useIsFocused } from 'expo-router';
import { playSound } from '../audio';
import { Avatar, Button, Text } from '../components';
import { AVAILABLE, COMPLETED, currentNodeIndex, nodeStates } from '../map/rules';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';
import MapScene from './MapScene';
import { climbPerPixel, mapLayout } from './layout';
import { createView, createWalker } from './motion';

const t = strings.map;
const LABEL = 140;
const TAP = 96; // over a crystal; drawn smaller further away, but never under 64
const TOKEN = 50;

/**
 * A world's map in 3D (Phase 6.10a trial). Takes the same `nodes`, `bestStars`, `color`,
 * `avatarId` and `onOpen` as the drawn map (map/WorldMap.js), so either can be shown. `readings`
 * (readings.js) is told how fast it runs.
 *
 * The 3D scene is only a picture. Names, stars, tap areas and the avatar's face are ordinary app
 * views on top: each drawn frame, the scene tells where they belong on the screen.
 */
export default function Map3D({ nodes, bestStars, color, palette, avatarId, onOpen, readings }) {
  const still = useReducedMotion();
  const active = useIsFocused();
  const [height, setHeight] = useState(1);
  const [aspect, setAspect] = useState(0.6);
  const [lockedTap, setLockedTap] = useState(null);
  const [shown, setShown] = useState([]);

  const map = useMemo(() => mapLayout(nodes), [nodes]);
  const states = useMemo(
    () =>
      nodeStates(
        nodes.map((n) => n.id),
        bestStars,
      ),
    [nodes, bestStars],
  );
  const current = currentNodeIndex(states);

  // They move by themselves between drawn frames, so they live outside React's state.
  const [first] = useState(current);
  const view = useMemo(() => createView(map.end, map.spots[first]?.d), [map, first]);
  const walker = useMemo(() => createWalker(map, first), [map, first]);

  // A newly lit crystal: the avatar hops to the next one and the view follows.
  useEffect(() => {
    walker.walkTo(current, still);
    view.goTo(map.spots[current].d, still);
  }, [current, map, view, walker, still]);

  // The "light crystal N first" note goes away by itself.
  useEffect(() => {
    if (!lockedTap) return undefined;
    const timer = setTimeout(() => setLockedTap(null), 2500);
    return () => clearTimeout(timer);
  }, [lockedTap]);

  const pan = usePanGesture({
    disableReanimated: true,
    activeOffsetY: [-8, 8],
    onBegin: () => view.hold(),
    onUpdate: (e) => view.dragBy(e.changeY * climbPerPixel(map, view.d, aspect, height)),
    onDeactivate: (e) => view.flick(e.velocityY * climbPerPixel(map, view.d, aspect, height)),
    onFinalize: () => setTimeout(view.settle, 100), // after the crystal under the finger is told
  });

  // Where the flat parts belong: the avatar first, then every crystal.
  const places = useSharedValue([]);
  const onPlaces = useCallback(
    (list, inView) => {
      places.set(list);
      setShown((before) => (before.join() === inView.join() ? before : inView));
    },
    [places],
  );

  return (
    <View style={styles.fill}>
      <GestureDetector gesture={pan}>
        <View
          style={styles.fill}
          collapsable={false}
          onLayout={(e) => {
            const { width, height: h } = e.nativeEvent.layout;
            if (h > 0) {
              setHeight(h);
              setAspect(width / h);
            }
          }}
        >
          <View
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <MapScene
              nodes={nodes}
              map={map}
              states={states}
              current={current}
              palette={palette}
              still={still}
              active={active}
              view={view}
              walker={walker}
              shake={lockedTap}
              onPlaces={onPlaces}
              readings={readings}
            />
          </View>
          {shown.map((i) => (
            <Spot
              key={nodes[i].id}
              index={i}
              title={nodes[i].title}
              state={states[i]}
              color={color}
              places={places}
              depth={nodes.length - i}
              onPress={() => {
                if (view.dragged) return;
                const locked = states[i].state !== AVAILABLE && states[i].state !== COMPLETED;
                playSound(locked ? 'wrong' : 'tap');
                if (locked) setLockedTap({ index: i, first: current + 1 });
                else onOpen?.(nodes[i].id, states[i]);
              }}
            />
          ))}
          <Token places={places} avatarId={avatarId} depth={nodes.length + 1} />
        </View>
      </GestureDetector>

      <ReaderButtons map={map} view={view} />

      {lockedTap ? (
        <View style={styles.note} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text variant="bodyStrong" align="center">
            🔒 {t.lightFirst(lockedTap.first)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** A crystal's tap area, number, stars and name. Its place: `[x, y, name's y, size, opacity]`. */
function Spot({ index, title, state, color, places, depth, onPress }) {
  const lit = state.state === COMPLETED;
  const glowing = state.state === AVAILABLE;
  const locked = !lit && !glowing;

  const tapStyle = useAnimatedStyle(() => {
    const p = places.get()[index + 1];
    if (!p) return { opacity: 0 };
    return {
      opacity: p[4],
      transform: [
        { translateX: p[0] - TAP / 2 },
        { translateY: p[1] - TAP / 2 },
        { scale: Math.max(64 / TAP, p[3]) },
      ],
    };
  });
  const labelStyle = useAnimatedStyle(() => {
    const p = places.get()[index + 1];
    if (!p) return { opacity: 0 };
    return {
      opacity: p[4],
      transform: [{ translateX: p[0] - LABEL / 2 }, { translateY: p[2] }, { scale: p[3] }],
    };
  });

  return (
    <>
      <Animated.View style={[styles.tap, { zIndex: depth }, tapStyle]}>
        <Pressable
          style={styles.fill}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={[
            t.crystal(index + 1, title),
            lit ? t.stars(state.stars) : glowing ? t.readyToPlay : t.locked,
          ].join(', ')}
          accessibilityState={{ disabled: locked }}
        />
      </Animated.View>
      <Animated.View
        style={[styles.label, { zIndex: depth }, labelStyle]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {lit ? (
          <Text style={styles.stars}>
            {[1, 2, 3].map((n) => (
              <Text key={n} style={n > state.stars && styles.starOff}>
                ⭐
              </Text>
            ))}
          </Text>
        ) : null}
        <View style={styles.name}>
          <View style={[styles.number, { backgroundColor: locked ? colors.textMuted : color }]}>
            <Text variant="caption" color="textOnPrimary">
              {locked ? '🔒' : index + 1}
            </Text>
          </View>
          <Text
            variant="caption"
            numberOfLines={2}
            color={locked ? 'textMuted' : 'text'}
            style={styles.nameText}
          >
            {title}
          </Text>
        </View>
      </Animated.View>
    </>
  );
}

/** The child's avatar as a standing token. Its place is its foot: `[x, y, size, opacity]`. */
function Token({ places, avatarId, depth }) {
  const style = useAnimatedStyle(() => {
    const p = places.get()[0];
    if (!p) return { opacity: 0 };
    return {
      opacity: p[3],
      transform: [
        { translateX: p[0] - TOKEN / 2 },
        { translateY: p[1] - TOKEN - 5 },
        { scale: p[2] },
      ],
    };
  });
  return (
    <Animated.View style={[styles.token, { zIndex: depth }, style]} pointerEvents="none">
      <View style={styles.tokenEdge} />
      <Avatar avatarId={avatarId} size={TOKEN} ringColor={colors.surface} />
    </Animated.View>
  );
}

/** With a screen reader on, a swipe can't move the map: two buttons do. */
function ReaderButtons({ map, view }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined; // browsers always say there is one
    let here = true;
    AccessibilityInfo.isScreenReaderEnabled().then((v) => here && setOn(Boolean(v)));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      here = false;
      sub?.remove();
    };
  }, []);
  if (!on) return null;
  const move = (way) => view.goTo(view.d + way * 8);
  return (
    <View style={styles.reader}>
      <Button title={t.mapUp} size="compact" variant="secondary" onPress={() => move(1)} />
      <Button title={t.mapDown} size="compact" variant="secondary" onPress={() => move(-1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tap: { position: 'absolute', left: 0, top: 0, width: TAP, height: TAP },
  label: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LABEL,
    alignItems: 'center',
    transformOrigin: 'top',
  },
  stars: {
    marginBottom: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    overflow: 'hidden',
    fontSize: 16,
    lineHeight: 20,
    backgroundColor: colors.surface,
  },
  starOff: { opacity: 0.25 },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    maxWidth: LABEL,
    paddingLeft: 3,
    paddingRight: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  nameText: { flexShrink: 1 },
  number: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  token: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: TOKEN,
    height: TOKEN + 5,
    transformOrigin: 'bottom',
  },
  // The token's thick edge, like the raised pieces of the HUD.
  tokenEdge: {
    position: 'absolute',
    left: 0,
    top: 5,
    width: TOKEN,
    height: TOKEN,
    borderRadius: TOKEN / 2,
    backgroundColor: colors.goldEdge,
  },
  reader: { position: 'absolute', right: spacing.md, top: spacing.md, gap: spacing.sm },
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
