import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FIRST_PATH, worldPaths } from '../../../../../shared/paths.js';
import { useWorldMusic } from '../../../audio';
import { Button, Text } from '../../../components';
import { getLesson, getWorld, useContentUpdates } from '../../../content';
import PathTabs from '../../../map/PathTabs';
import WorldMap from '../../../map/WorldMap';
import QuestGiver from '../../../quests/QuestGiver';
import { sceneryOf } from '../../../scenery';
import { timeOfPath } from '../../../scenery/logic';
import { usePlayerStore } from '../../../stores/playerStore';
import { useBestStars } from '../../../stores/progressStore';
import { useSettingsStore } from '../../../stores/settingsStore';
import strings from '../../../strings';
import { colors, spacing, worldArt, worldColors } from '../../../theme';

// G2 World map: the world's crystal path, read from its JSON, lit from the player's progress. A
// world with more than one path (grades 1–2 and 3–4, Phase 6.3a) shows tabs; the phone remembers
// the last one per world.
export default function WorldMapScreen() {
  const { worldId } = useLocalSearchParams();
  useWorldMusic(worldId);
  const router = useRouter();
  const avatarId = usePlayerStore((s) => s.avatarId);
  const bestStars = useBestStars();
  const world = getWorld(worldId);
  const lessonUpdates = useContentUpdates();
  const paths = useMemo(() => worldPaths(world), [world]);
  const savedPath = useSettingsStore((s) => s.mapPaths?.[worldId]);
  const setMapPath = useSettingsStore((s) => s.setMapPath);
  const path = paths.find((p) => p.id === savedPath) ?? paths[0];
  const pathId = path?.id ?? FIRST_PATH;

  const nodes = useMemo(
    () =>
      (path?.lessons ?? []).map(({ id, x, y }) => ({
        id,
        x,
        y,
        title: getLesson(id)?.title ?? id,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- titles change with downloads
    [path, lessonUpdates],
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
        <QuestGiver world={world} pathId={pathId} color={theme.ink ?? theme.primary} />
      </View>

      <PathTabs
        paths={paths}
        selected={pathId}
        color={theme.ink ?? theme.primary}
        onSelect={(id) => setMapPath(world.id, id)}
      />

      <WorldMap
        key={pathId}
        nodes={nodes}
        bestStars={bestStars}
        color={theme.primary}
        decor={worldArt[world.id]?.decor}
        scenery={sceneryOf(world.id)}
        time={timeOfPath(paths.indexOf(path))}
        avatarId={avatarId}
        onOpen={(lessonId) => router.push(`/lesson/${lessonId}`)}
      />

      <View style={styles.bar}>
        <Button
          title={strings.game.quests}
          icon="📜"
          href="/quests"
          variant="secondary"
          size="compact"
          style={styles.flex}
        />
        <Button
          title={strings.game.trophies}
          icon="🏆"
          href="/trophies"
          variant="secondary"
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
