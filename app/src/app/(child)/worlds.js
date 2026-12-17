import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '../../components';
import { listWorlds } from '../../content';
import { nodeStates, worldSummary } from '../../map/rules';
import { useBestStars } from '../../stores/progressStore';
import { useSessionStore } from '../../stores/sessionStore';
import strings from '../../strings';
import { colors, guideArt, spacing, worldArt, worldColors } from '../../theme';

const t = strings.map;

// Worlds whose lessons aren't written yet. Letterwood opens in 4.1.
const COMING_SOON = new Set(['letterwood']);

// G1 World select: every world in the content, with this child's stars and lit crystals.
// Both MVP worlds are open from the start (GDD §7), once their lessons exist.
export default function Worlds() {
  const router = useRouter();
  const child = useSessionStore((s) => s.activeChild);
  const bestStars = useBestStars(child?.id);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.worlds}</Text>

      {listWorlds().map((w) => {
        const summary = worldSummary(
          nodeStates(
            w.lessons.map((l) => l.id),
            bestStars,
          ),
        );
        const subject = t.subjects[w.subject] ?? w.subject;
        const soon = COMING_SOON.has(w.id);
        return (
          <Card
            key={w.id}
            onPress={soon ? undefined : () => router.push(`/map/${w.id}`)}
            style={[
              styles.world,
              { backgroundColor: worldColors[w.id]?.primary ?? colors.primary },
              soon && styles.soon,
            ]}
            accessibilityLabel={
              soon
                ? `${w.name}, ${subject}: ${t.comingSoon}`
                : `${t.worldCard(w.name, subject)}. ${t.worldLit(summary.lit, summary.total)}, ${t.stars(summary.stars)}`
            }
          >
            <Text style={styles.worldEmoji}>{worldArt[w.id]?.emoji ?? '🗺️'}</Text>
            <View style={styles.worldText}>
              <Text variant="title" color="textOnPrimary">
                {w.name}
              </Text>
              <Text variant="bodyStrong" color="textOnPrimary">
                {subject} · {w.guide.name} {guideArt[w.guide.id] ?? ''}
              </Text>
              {soon ? (
                <View style={styles.badge}>
                  <Text variant="caption">🚧 {t.comingSoon}</Text>
                </View>
              ) : (
                <Text variant="caption" color="textOnPrimary">
                  {t.worldStars(summary.stars, summary.maxStars)} ·{' '}
                  {t.worldLit(summary.lit, summary.total)}
                </Text>
              )}
            </View>
          </Card>
        );
      })}

      <View style={styles.row}>
        <Button
          title={strings.child.shop}
          icon="🛍️"
          href="/shop"
          variant="accent"
          style={styles.flex}
        />
        <Button
          title={strings.child.trophies}
          icon="🏆"
          href="/trophies"
          variant="secondary"
          style={styles.flex}
        />
      </View>
      <Button
        title={strings.child.settings}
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
