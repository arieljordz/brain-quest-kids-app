import { useMemo, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Redirect, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from '../../components';
import { MAP_TRIAL } from '../../config';
import { getLesson, getWorld } from '../../content';
import WorldMap from '../../map/WorldMap';
import { sceneryOf } from '../../scenery';
import { timeOfPath } from '../../scenery/logic';
import Map3D from '../../scenery3d/Map3D';
import { NUMERIA_MORNING } from '../../scenery3d/palettes';
import { NO_FRAMES, appStartMs, countFrame, createReadings } from '../../scenery3d/readings';
import { usePlayerStore } from '../../stores/playerStore';
import { colors, spacing, worldColors } from '../../theme';

const START = { 'numeria.l01': 3, 'numeria.l02': 2 };

// Named A and B, so a child trying both isn't told which one is new.
const MAPS = { a: '3D map', b: 'Today’s map' };

// D5 Map trial (Phase 6.10a; development builds and the trial build only): Numeria's grades 1–2 map
// in 3D and as it is today, with the same made-up progress, and how fast each one runs.
// "Finish next" pretends the child finished the next crystal; nothing is saved or sent.
export default function MapTrial() {
  const avatarId = usePlayerStore((s) => s.avatarId);
  const [best, setBest] = useState(START);
  const [open, setOpen] = useState(() => ({ map: 'a', readings: createReadings() }));
  const [numbers, setNumbers] = useState(true);
  const [tapped, setTapped] = useState(null);
  const nodes = useMemo(
    () =>
      (getWorld('numeria')?.lessons ?? []).map(({ id, x, y }) => ({
        id,
        x,
        y,
        title: getLesson(id)?.title ?? id,
      })),
    [],
  );

  if (!__DEV__ && !MAP_TRIAL) return <Redirect href="/" />;

  const done = nodes.filter((n) => best[n.id]).length;
  const finishNext = () => {
    const next = nodes.find((n) => !best[n.id]);
    if (next) setBest({ ...best, [next.id]: (done % 3) + 1 });
  };
  const show = (map) => {
    if (map !== open.map) setOpen({ map, readings: createReadings() });
  };
  const shared = {
    nodes,
    bestStars: best,
    avatarId,
    onOpen: (id) => setTapped(getLesson(id)?.title ?? id),
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: 'Map trial' }} />
      <View style={styles.tabs}>
        {Object.keys(MAPS).map((map) => (
          <Button
            key={map}
            title={`Map ${map.toUpperCase()}`}
            size="compact"
            variant={open.map === map ? 'primary' : 'secondary'}
            style={styles.flex}
            onPress={() => show(map)}
          />
        ))}
      </View>

      {open.map === 'a' ? (
        <Map3D
          {...shared}
          color={worldColors.numeria.ink}
          palette={NUMERIA_MORNING}
          readings={open.readings}
        />
      ) : (
        <TodaysMap {...shared} readings={open.readings} />
      )}

      <View style={styles.bar}>
        {numbers ? (
          <>
            <Speed name={MAPS[open.map]} readings={open.readings} />
            <Text variant="caption" color="textMuted">
              {done} of {nodes.length} finished
              {tapped ? ` · would open “${tapped}”` : ''}
            </Text>
          </>
        ) : null}
        <View style={styles.buttons}>
          <Button
            title="Finish next"
            size="compact"
            disabled={done === nodes.length}
            style={styles.button}
            onPress={finishNext}
          />
          <Button
            title="Reset"
            size="compact"
            variant="secondary"
            style={styles.button}
            onPress={() => setBest({})}
          />
          <Button
            title={numbers ? 'Hide' : 'Show'}
            size="compact"
            variant="ghost"
            style={styles.button}
            onPress={() => setNumbers(!numbers)}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

/** Numeria's map as in the game, timed like the 3D one. */
function TodaysMap({ readings, ...map }) {
  // Scrolling and the avatar run on the phone's UI thread, so its frames are the ones to count.
  const count = useSharedValue(NO_FRAMES);
  const second = readings.second;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet';
    const next = countFrame(count.get(), (timeSincePreviousFrame ?? 0) / 1000);
    if (next.seconds < 1) {
      count.set(next);
      return;
    }
    count.set(NO_FRAMES);
    scheduleOnRN(second, next);
  });
  return (
    <View
      style={styles.flex}
      // The map draws itself once it knows its size: it is on the screen a frame later.
      onLayout={() => requestAnimationFrame(() => requestAnimationFrame(readings.opened))}
    >
      <WorldMap
        {...map}
        color={worldColors.numeria.primary}
        scenery={sceneryOf('numeria')}
        time={timeOfPath(0)}
      />
    </View>
  );
}

const inSeconds = (ms) => (ms == null ? '…' : `${(ms / 1000).toFixed(1)} s`);

/** The numbers. On their own, so that showing them doesn't draw the map again. */
function Speed({ name, readings }) {
  const r = useSyncExternalStore(readings.subscribe, readings.get, readings.get);
  const still = useReducedMotion();
  const start = appStartMs();
  return (
    <View>
      <Text variant="caption">
        {name} · opened in {inSeconds(r.openMs)}
        {start == null ? '' : ` · app code started in ${inSeconds(start)}`}
      </Text>
      <Text variant="caption">
        {still
          ? '“Reduce motion” is on: turn it off to measure frames'
          : r.fps == null
            ? 'Counting frames…'
            : `${r.fps} frames a second · average ${r.average} · lowest ${r.lowest} · longest frame ${r.longestMs} ms`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: NUMERIA_MORNING.sky },
  flex: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surface,
  },
  bar: { gap: spacing.sm, padding: spacing.md, backgroundColor: colors.surface },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  button: { flexGrow: 1, paddingHorizontal: spacing.sm },
});
