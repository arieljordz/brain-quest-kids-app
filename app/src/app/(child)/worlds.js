import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '../../components';
import { worldPaths } from '../../../../shared/paths.js';
import { listWorlds, useContentUpdates } from '../../content';
import { nodeStates, worldSummary } from '../../map/rules';
import { COMING_SOON } from '../../quests/logic';
import { sceneryOf } from '../../scenery';
import { useBestStars } from '../../stores/progressStore';
import { useStatsStore } from '../../stats';
import { formatCount, groupCount } from '../../stats/logic';
import strings from '../../strings';
import { colors, radius, spacing, worldArt, worldColors } from '../../theme';
import { shade } from '../../theme/shade';

const t = strings.map;
const sumOf = (list, key) => list.reduce((total, item) => total + item[key], 0);

// G1 World select, the first screen: every world in the content, with the player's stars and lit
// crystals. Every world is open from the start (GDD §7).
export default function Worlds() {
  useContentUpdates(); // newer text from the server shows as soon as it downloads
  const router = useRouter();
  const bestStars = useBestStars();
  const worldCounts = useStatsStore((s) => s.worlds);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.game.worlds}</Text>

      {listWorlds().map((w) => {
        // One summary per path; most worlds have one (grades 3–4 came as a second path in 6.3a).
        const paths = worldPaths(w).map((p) => ({
          name: p.name,
          ...worldSummary(
            nodeStates(
              p.lessons.map((l) => l.id),
              bestStars,
            ),
          ),
        }));
        const summary = paths[0];
        const progressText =
          paths.length > 1
            ? paths.map((p) => t.pathSpoken(p.name, p.lit, p.total, t.stars(p.stars))).join('. ')
            : `${t.worldLit(summary.lit, summary.total)}, ${t.stars(summary.stars)}`;
        const subject = t.subjects[w.subject] ?? w.subject;
        const soon = COMING_SOON.has(w.id);
        const ink = worldColors[w.id]?.ink ?? colors.primary;
        const Scene = sceneryOf(w.id)?.Card; // the world as a real place (Phase 6.9a)
        const players = groupCount(worldCounts, w.id);
        const playersText = players ? t.worldPlayers(formatCount(players), w.name) : null;
        return (
          <Card
            key={w.id}
            onPress={soon ? undefined : () => router.push(`/map/${w.id}`)}
            style={[
              styles.world,
              { backgroundColor: ink },
              Scene && [styles.scenic, { borderBottomColor: shade(ink, -0.35) }],
              soon && styles.soon,
            ]}
            accessibilityLabel={
              soon
                ? `${w.name}, ${subject}: ${t.comingSoon}`
                : `${t.worldCard(w.name, subject)}. ${progressText}${playersText ? `. ${playersText.replace('👥 ', '')}` : ''}`
            }
          >
            {Scene ? (
              <View style={[StyleSheet.absoluteFill, styles.scene]} pointerEvents="none">
                <Scene />
              </View>
            ) : (
              <Text style={styles.worldEmoji}>{worldArt[w.id]?.emoji ?? '🗺️'}</Text>
            )}
            <View style={Scene ? [styles.panel, { backgroundColor: ink }] : styles.worldText}>
              <Text variant="title" color="textOnPrimary">
                {w.name}
              </Text>
              {/* Without the guide's name, so it stays on one line and all the cards match. */}
              <Text
                variant="bodyStrong"
                color="textOnPrimary"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {subject}
              </Text>
              {soon ? (
                <View style={styles.badge}>
                  <Text variant="caption">🚧 {t.comingSoon}</Text>
                </View>
              ) : (
                <>
                  {paths.length > 1 ? (
                    <>
                      <Text variant="caption" color="textOnPrimary">
                        {t.worldStars(sumOf(paths, 'stars'), sumOf(paths, 'maxStars'))}
                      </Text>
                      {paths.map((p) => (
                        <Text key={p.name} variant="caption" color="textOnPrimary">
                          {t.pathLine(p.name, p.lit, p.total)}
                        </Text>
                      ))}
                    </>
                  ) : (
                    <Text variant="caption" color="textOnPrimary">
                      {t.worldStars(summary.stars, summary.maxStars)} ·{' '}
                      {t.worldLit(summary.lit, summary.total)}
                    </Text>
                  )}
                  {playersText ? (
                    <Text variant="caption" color="textOnPrimary">
                      {playersText}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          </Card>
        );
      })}

      <View style={styles.row}>
        <Button
          title={strings.game.quests}
          icon="📜"
          href="/quests"
          variant="secondary"
          style={styles.flex}
        />
        <Button
          title={strings.game.trophies}
          icon="🏆"
          href="/trophies"
          variant="secondary"
          style={styles.flex}
        />
      </View>
      <Button
        title={strings.game.settings}
        icon="⚙️"
        href="/settings"
        variant="ghost"
        size="compact"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  world: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderWidth: 0,
    minHeight: 120,
  },
  // A thick lower edge, like the HUD's pieces.
  scenic: {
    padding: spacing.md,
    borderBottomWidth: 6,
  },
  scene: {
    borderRadius: radius.lg - 2,
    overflow: 'hidden',
  },
  // The text stands on the world's color, so it reads clearly over any scene.
  panel: {
    flexShrink: 1,
    maxWidth: '72%', // always leaves some of the scene showing
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  worldEmoji: {
    fontSize: 56,
    lineHeight: 64,
  },
  worldText: {
    flex: 1,
    gap: spacing.xs,
  },
  soon: {
    opacity: 0.6,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
});
