import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from '../../components';
import WorldMap from '../../map/WorldMap';
import { colors, spacing, worldArt, worldColors } from '../../theme';

const COUNT = 24;

// D2 Map test: a 24-crystal map to check scrolling and the unlock walk (development builds only).
// "Finish next" pretends the child finished the next crystal; nothing is saved.
export default function DevMap() {
  const [best, setBest] = useState({});
  const nodes = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        id: `dev.l${String(i + 1).padStart(2, '0')}`,
        // A winding path from the bottom to the top.
        x: 0.5 + 0.38 * Math.sin(i * 0.9),
        y: 1 - i / (COUNT - 1),
        title: `Test lesson ${i + 1}`,
      })),
    [],
  );

  if (!__DEV__) return <Redirect href="/" />;

  const done = Object.keys(best).length;
  const finishNext = () =>
    done < COUNT && setBest((b) => ({ ...b, [nodes[done].id]: (done % 3) + 1 }));

  return (
    <SafeAreaView edges={['bottom']} style={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: 'Map test (24 crystals)' }} />
      <WorldMap
        nodes={nodes}
        bestStars={best}
        color={worldColors.numeria.primary}
        decor={worldArt.numeria.decor}
        avatarId="avatar.kid-1"
        onOpen={() => {}}
      />
      <View style={styles.bar}>
        <Text variant="caption" color="textMuted" style={styles.flex}>
          {done} of {COUNT} finished
        </Text>
        <Button title="Finish next" size="compact" onPress={finishNext} />
        <Button title="Reset" size="compact" variant="secondary" onPress={() => setBest({})} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: `${worldColors.numeria.primary}1F`,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
  },
});
