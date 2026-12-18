import { StyleSheet, View } from 'react-native';
import { Card, ProgressBar, Screen, Text } from '../../components';
import { ACHIEVEMENTS, achievementFacts, achievementProgress } from '../../achievements';
import { listWorlds } from '../../content';
import { getItem } from '../../items';
import { bestStarsOf, levelProgress } from '../../lesson/progress';
import { useChildProgress } from '../../stores/progressStore';
import { useSessionStore } from '../../stores/sessionStore';
import strings from '../../strings';
import Medal from '../../trophies/Medal';
import { colors, spacing } from '../../theme';

const t = strings.trophies;

// G10 Trophy room: unlocked badges in color, then the locked ones as silhouettes with how to earn
// them and how close the child is (GDD §11).
export default function Trophies() {
  const child = useSessionStore((s) => s.activeChild);
  const progress = useChildProgress(child?.id);
  const worlds = listWorlds().map((w) => ({ id: w.id, lessonIds: w.lessons.map((l) => l.id) }));
  const facts = achievementFacts({
    bestStars: bestStarsOf(progress),
    worlds,
    level: levelProgress(progress.xp).level,
    daysPlayed: progress.daysPlayed,
    itemsPurchased: progress.items.filter((id) => getItem(id)?.source === 'shop').length,
    retrySuccesses: progress.retrySuccesses,
  });
  const unlocked = ACHIEVEMENTS.filter((a) => progress.achievements?.[a.id]);
  const locked = ACHIEVEMENTS.filter((a) => !progress.achievements?.[a.id]);

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{t.title}</Text>
      <Text variant="bodyStrong" color="textMuted">
        🏆 {t.count(unlocked.length, ACHIEVEMENTS.length)}
      </Text>

      {unlocked.length ? (
        <View style={styles.section}>
          <Text variant="heading">{t.unlocked}</Text>
          <View style={styles.grid}>
            {unlocked.map((badge) => (
              <Card key={badge.id} style={[styles.badge, styles.badgeUnlocked]}>
                <View
                  accessible
                  accessibilityLabel={t.unlockedLabel(badge.name, badge.description)}
                >
                  <View style={styles.medal}>
                    <Medal badge={badge} />
                  </View>
                  <Text variant="bodyStrong" align="center">
                    {badge.name}
                  </Text>
                  <Text variant="caption" color="textMuted" align="center">
                    {badge.description}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </View>
      ) : null}

      {locked.length ? (
        <View style={styles.section}>
          <Text variant="heading">{t.locked}</Text>
          <View style={styles.grid}>
            {locked.map((badge) => {
              const { progress: have, target } = achievementProgress(badge, facts, worlds);
              return (
                <Card key={badge.id} style={styles.badge}>
                  <View accessible accessibilityLabel={t.lockedLabel(badge.name, badge.hint)}>
                    <View style={styles.medal}>
                      <Medal badge={badge} locked />
                    </View>
                    <Text variant="bodyStrong" align="center" color="textMuted">
                      {badge.name}
                    </Text>
                    <Text variant="caption" align="center">
                      {badge.hint}
                    </Text>
                  </View>
                  {target > 1 ? (
                    <View style={styles.progress}>
                      <ProgressBar
                        value={have / target}
                        height={10}
                        color={colors.accent}
                        label={t.progressLabel(have, target)}
                        style={styles.bar}
                      />
                      <Text variant="caption" color="textMuted" align="center">
                        {t.progress(have, target)}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badge: {
    // Two to a row; an odd last badge keeps its size.
    width: '48%',
    padding: spacing.md,
    gap: spacing.xs,
  },
  badgeUnlocked: {
    borderColor: colors.accent,
  },
  medal: {
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  progress: {
    marginTop: 'auto',
    gap: 2,
  },
  // ProgressBar grows to fill a row; in this column it takes its own height.
  bar: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
});
