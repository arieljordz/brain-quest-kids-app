import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorldMusic } from '../../../audio';
import { Button, Text } from '../../../components';
import { getLesson, getWorld } from '../../../content';
import WorldMap from '../../../map/WorldMap';
import QuestGiver from '../../../quests/QuestGiver';
import { useBestStars, useEquipped } from '../../../stores/progressStore';
import { useSessionStore } from '../../../stores/sessionStore';
import strings from '../../../strings';
import { colors, spacing, worldArt, worldColors } from '../../../theme';

// G2 World map: the world's crystal path, read from its JSON, lit from this child's progress.
export default function WorldMapScreen() {
  const { worldId } = useLocalSearchParams();
  useWorldMusic(worldId);
  const router = useRouter();
  const child = useSessionStore((s) => s.activeChild);
  const equipped = useEquipped(child?.id);
  const bestStars = useBestStars(child?.id);
  const world = getWorld(worldId);

  const nodes = useMemo(
    () =>
      (world?.lessons ?? []).map(({ id, x, y }) => ({
        id,
        x,
        y,
        title: getLesson(id)?.title ?? id,
      })),
    [world],
  );

  if (!world) return <Redirect href="/worlds" />;
  const theme = worldColors[world.id] ?? { primary: colors.primary, secondary: colors.primary };

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.screen, { backgroundColor: tint(theme.primary) }]}
    >
      <View style={styles.header}>
        <Text variant="title" color={theme.ink ?? theme.primary} style={styles.title}>
          {world.name}
        </Text>
        <QuestGiver world={world} childId={child?.id} color={theme.ink ?? theme.primary} />
      </View>

      <WorldMap
        nodes={nodes}
        bestStars={bestStars}
        color={theme.primary}
        decor={worldArt[world.id]?.decor}
        avatarId={child?.avatarId}
        equipped={equipped}
        onOpen={(lessonId) => router.push(`/lesson/${lessonId}`)}
      />

      <View style={styles.bar}>
        <Button
          title={strings.child.quests}
          icon="📜"
          href="/quests"
          variant="secondary"
          size="compact"
          style={styles.flex}
        />
        <Button
          title={strings.child.shop}
          icon="🛍️"
          href="/shop"
          variant="accent"
          size="compact"
          style={styles.flex}
        />
      </View>
    </SafeAreaView>
  );
}

/** A pale wash of the world's colour for the map background. */
function tint(hex) {
  return `${hex}1F`;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  title: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  flex: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
});
