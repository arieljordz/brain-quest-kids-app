import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '../../components';
import { listWorlds } from '../../content';
import { nodeStates, worldSummary } from '../../map/rules';
import { COMING_SOON } from '../../quests/logic';
import { useBestStars } from '../../stores/progressStore';
import { useStatsStore } from '../../stats';
import { formatCount, groupCount } from '../../stats/logic';
import strings from '../../strings';
import { colors, spacing, worldArt, worldColors } from '../../theme';

const t = strings.map;

// G1 World select, the first screen: every world in the content, with the player's stars and lit
// crystals. Every world is open from the start (GDD §7).
export default function Worlds() {
  const router = useRouter();
  const bestStars = useBestStars();
  const worldCounts = useStatsStore((s) => s.worlds);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.game.worlds}</Text>

      {listWorlds().map((w) => {
        const summary = worldSummary(
          nodeStates(
            w.lessons.map((l) => l.id),
            bestStars,
          ),
        );
        const subject = t.subjects[w.subject] ?? w.subject;
        const soon = COMING_SOON.has(w.id);
        const players = groupCount(worldCounts, w.id);
        const playersText = players ? t.worldPlayers(formatCount(players), w.name) : null;
        return (
          <Card
            key={w.id}
            onPress={soon ? undefined : () => router.push(`/map/${w.id}`)}
            style={[
              styles.world,
              { backgroundColor: worldColors[w.id]?.ink ?? colors.primary },
              soon && styles.soon,
            ]}
            accessibilityLabel={
              soon
                ? `${w.name}, ${subject}: ${t.comingSoon}`
                : `${t.worldCard(w.name, subject)}. ${t.worldLit(summary.lit, summary.total)}, ${t.stars(summary.stars)}${playersText ? `. ${playersText.replace('👥 ', '')}` : ''}`
            }
          >
            <Text style={styles.worldEmoji}>{worldArt[w.id]?.emoji ?? '🗺️'}</Text>
            <View style={styles.worldText}>
              <Text variant="title" color="textOnPrimary">
                {w.name}
              </Text>
              <Text variant="bodyStrong" color="textOnPrimary">
                {subject} · {w.guide.name}
              </Text>
              {soon ? (
                <View style={styles.badge}>
                  <Text variant="caption">🚧 {t.comingSoon}</Text>
                </View>
              ) : (
                <>
                  <Text variant="caption" color="textOnPrimary">
                    {t.worldStars(summary.stars, summary.maxStars)} ·{' '}
                    {t.worldLit(summary.lit, summary.total)}
                  </Text>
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
