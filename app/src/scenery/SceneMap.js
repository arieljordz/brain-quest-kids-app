import { memo, useEffect, useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, {
  Easing,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { ROAD_WIDTH, mistyPoints, roadSegment, slices } from './logic';

const EDGE = 7; // the road's thickness
const DRIFT = 16; // how far mist moves to each side
const MAX_TWINKLES = 8;
const PUFF_SCALE = 4;

/**
 * The place behind a world's crystals (Phase 6.9a): its scenery, the path, mist over the part not
 * reached yet and a few twinkles. It is decoration only: screen readers skip it and taps pass
 * through. Only the mist and twinkles move, and only while the map is on screen.
 */
export default function SceneMap({ scenery, time, width, height, points, current }) {
  const reduceMotion = useReducedMotion();
  const moving = useIsFocused() && !reduceMotion;
  const colors = scenery.palettes[time] ?? scenery.palettes.morning;
  const { items, twinkles } = useMemo(
    () => scenery.draw({ width, height, points, colors }),
    [scenery, width, height, points, colors],
  );

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.clip]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {slices(height).map((s) => (
        <Strip key={s.top} top={s.top} height={s.height} width={width} items={items} />
      ))}
      <Road points={points} current={current} width={width} height={height} colors={scenery.road} />
      {twinkles.slice(0, MAX_TWINKLES).map((spot, i) => (
        <Twinkle key={i} spot={spot} delay={i * 450} moving={moving} />
      ))}
      <Mist points={mistyPoints(points, current)} width={width} moving={moving} />
    </View>
  );
}

/** One strip of the still scenery, drawn once: only what reaches into it. */
const Strip = memo(function Strip({ top, height, width, items }) {
  const bottom = top + height;
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 ${top} ${width} ${height}`}
      style={[styles.strip, { top }]}
    >
      {items
        .filter((item) => item.bottom >= top && item.top <= bottom)
        .map((item) => (
          <G key={item.key}>{item.el}</G>
        ))}
    </Svg>
  );
});

/** The path: a thick road, sandy up to the next crystal and grey after it. */
const Road = memo(function Road({ points, current, width, height, colors: c }) {
  if (!points.length) return null;
  const first = points[0];
  const segments = [
    { d: `M${first.left} ${height + 20}V${first.top}`, top: first.top, bottom: height, open: true },
    ...points.slice(1).map((b, i) => ({
      d: roadSegment(points[i], b),
      top: b.top,
      bottom: points[i].top,
      open: i + 1 <= current,
    })),
  ].reverse(); // the open part lies on top where they meet
  return slices(height).map((s) => {
    const here = segments.filter(
      (g) => g.bottom + ROAD_WIDTH >= s.top && g.top - ROAD_WIDTH <= s.top + s.height,
    );
    const stroke = (key, color, strokeWidth, extra) =>
      here.map((g) => (
        <Path
          key={`${key}${g.top}`}
          d={g.d}
          fill="none"
          stroke={g.open ? c[color[0]] : c[color[1]]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          {...extra}
        />
      ));
    return (
      <Svg
        key={s.top}
        width={width}
        height={s.height}
        viewBox={`0 ${s.top} ${width} ${s.height}`}
        style={[styles.strip, { top: s.top }]}
      >
        <G transform={`translate(0 ${EDGE})`}>
          {stroke('edge', ['openEdge', 'lockedEdge'], ROAD_WIDTH)}
        </G>
        {stroke('top', ['open', 'locked'], ROAD_WIDTH)}
        {stroke('pebble', ['openPebble', 'lockedPebble'], c.planks ? ROAD_WIDTH - 6 : 7, {
          strokeDasharray: c.planks ? '3 8' : '3 19',
          strokeLinecap: c.planks ? 'butt' : 'round',
        })}
      </Svg>
    );
  });
});

/** 0 → 1 → 0 … while `moving`; stands still otherwise. */
function useSwing(duration, moving, delay = 0) {
  const value = useSharedValue(0);
  useEffect(() => {
    if (!moving) return undefined;
    value.set(0);
    value.set(
      withDelay(
        delay,
        withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true),
      ),
    );
    return () => cancelAnimation(value);
  }, [moving, duration, delay, value]);
  return value;
}

/** Thin mist around the crystals not reached yet. A bank fades away when its crystal opens. */
function Mist({ points, width, moving }) {
  const swing = useSwing(7000, moving);
  const left = useAnimatedStyle(() => ({
    transform: [{ translateX: (swing.get() - 0.5) * 2 * DRIFT }],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [{ translateX: (0.5 - swing.get()) * 2 * DRIFT }],
  }));
  const banks = (parts) =>
    points.map((p) => (
      <Animated.View key={p.top} exiting={FadeOut.duration(900)}>
        {parts.map(([x, y, w, h], i) => (
          <Puff key={i} x={x * width} y={p.top + y} width={w * width} height={h} />
        ))}
      </Animated.View>
    ));
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, left]}>
        {banks([
          [0.2, -30, 0.95, 84],
          [0.8, 44, 0.7, 60],
        ])}
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, right]}>
        {banks([
          [0.8, -8, 0.95, 90],
          [0.25, 30, 0.8, 70],
        ])}
      </Animated.View>
    </>
  );
}

/**
 * A soft puff of mist around (x, y). Drawn small and scaled up: it has no sharp edges to lose, and
 * it takes a sixteenth of the memory.
 */
function Puff({ x, y, width, height }) {
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const w = Math.round(width / PUFF_SCALE);
  const h = Math.round(height / PUFF_SCALE);
  return (
    <View style={[styles.puff, { left: x - w / 2, top: y - h / 2 }]}>
      <Svg width={w} height={h}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
            <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.32} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function Twinkle({ spot, delay, moving }) {
  const swing = useSwing(1600, moving, delay);
  const style = useAnimatedStyle(() => ({
    opacity: 0.35 + swing.get() * 0.65,
    transform: [{ scale: 0.7 + swing.get() * 0.5 }],
  }));
  return (
    <Animated.View style={[styles.twinkle, { left: spot.x - 8, top: spot.y - 8 }, style]}>
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Path d="M8 0Q8.8 7.2 16 8Q8.8 8.8 8 16Q7.2 8.8 0 8Q7.2 7.2 8 0z" fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  strip: {
    position: 'absolute',
    left: 0,
  },
  puff: {
    position: 'absolute',
    transform: [{ scale: PUFF_SCALE }],
  },
  twinkle: {
    position: 'absolute',
  },
});
