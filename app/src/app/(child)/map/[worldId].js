import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../../components';
import strings from '../../../strings';
import { spacing, worldColors } from '../../../theme';

const NAMES = { numeria: 'Numeria', letterwood: 'Letterwood' };
const FIRST_LESSON = {
  numeria: { id: 'numeria.l01', title: 'Counting to 20' },
  letterwood: { id: 'letterwood.l01', title: 'Letter Friends' },
};

// G2 World map
export default function WorldMap() {
  const { worldId } = useLocalSearchParams();
  const color = worldColors[worldId]?.primary;
  const first = FIRST_LESSON[worldId];

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title" color={color}>
        {NAMES[worldId] ?? worldId}
      </Text>

      <Placeholder
        id="G2"
        title="World map"
        phase="3.1"
        note={
          "A scrollable map of crystal nodes along a path, with the child's avatar on the current node and the quest giver."
        }
      />

      {first ? (
        <Button
          title={`💎 1 · ${first.title}`}
          href={`/lesson/${first.id}`}
          style={{ backgroundColor: color, borderColor: color }}
        />
      ) : null}

      <View style={styles.row}>
        <Button
          title={strings.child.quests}
          icon="📜"
          href="/quests"
          variant="secondary"
          style={styles.flex}
        />
        <Button
          title={strings.child.shop}
          icon="🛍️"
          href="/shop"
          variant="accent"
          style={styles.flex}
        />
      </View>
      <Button
        title={strings.child.trophies}
        icon="🏆"
        href="/trophies"
        variant="ghost"
        size="compact"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
});
