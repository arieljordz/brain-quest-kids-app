import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../../components';
import { getLesson, getWorld } from '../../../content';
import strings from '../../../strings';
import { spacing, worldColors } from '../../../theme';

// G2 World map
export default function WorldMap() {
  const { worldId } = useLocalSearchParams();
  const color = worldColors[worldId]?.primary;
  const world = getWorld(worldId);
  // The real map with crystal nodes comes in 3.1; until then, a button per lesson.
  const lessons = (world?.lessons ?? []).map(({ id }) => getLesson(id)).filter(Boolean);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title" color={color}>
        {world?.name ?? worldId}
      </Text>

      <Placeholder
        id="G2"
        title="World map"
        phase="3.1"
        note={
          "A scrollable map of crystal nodes along a path, with the child's avatar on the current node and the quest giver."
        }
      />

      {lessons.map((lesson, i) => (
        <Button
          key={lesson.id}
          title={`💎 ${i + 1} · ${lesson.title}`}
          href={`/lesson/${lesson.id}`}
          style={{ backgroundColor: color, borderColor: color }}
        />
      ))}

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
