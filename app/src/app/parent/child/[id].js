import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Avatar, Button, Card, FormError, ProgressBar, Screen, Text } from '../../../components';
import { useChild } from '../../../api/children';
import { useChildReport } from '../../../api/report';
import { getLesson, getWorld } from '../../../content';
import { useProgressStore } from '../../../stores/progressStore';
import strings from '../../../strings';
import { colors, spacing, worldArt, worldColors } from '../../../theme';

const t = strings.report;

// P2 Child report: level, lessons, time this week, accuracy, each world, strongest skills and those
// that need practice, and recent lessons (SRS §7.3 GET /report). Needs the server.
export default function ChildReport() {
  const { id } = useLocalSearchParams();
  const { child } = useChild(id);
  const equipped = useProgressStore((s) => s.byChild[id]?.equipped);
  const { data: report, isPending, isError, refetch, isRefetching } = useChildReport(id);

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen options={{ title: child?.displayName ?? strings.parent.report }} />
      {child ? (
        <View style={styles.header}>
          <Avatar avatarId={child.avatarId} equipped={equipped} size={64} style={styles.avatar} />
          <View style={styles.flex}>
            <Text variant="title">{child.displayName}</Text>
            <Text color="textMuted">
              {strings.profiles.gradeLabel(child.grade)}
              {report ? ` · ${t.level(report.summary.level)}` : ''}
            </Text>
          </View>
        </View>
      ) : null}

      {isPending ? <ActivityIndicator color={colors.primary} /> : null}
      {isError ? (
        <>
          <FormError message={t.loadFailed} />
          <Button
            title={t.retry}
            onPress={() => refetch()}
            disabled={isRefetching}
            variant="secondary"
            size="compact"
          />
        </>
      ) : null}

      {report ? (
        <>
          <View style={styles.tiles}>
            <Tile label={t.lessons} value={String(report.summary.lessonsCompleted)} />
            <Tile label={t.stars} value={`⭐ ${report.summary.totalStars}`} />
            <Tile
              label={t.timeThisWeek}
              value={t.minutes(report.summary.minutesThisWeek)}
              note={t.lessonsThisWeek(report.summary.lessonsThisWeek)}
            />
            <Tile
              label={t.accuracy}
              value={t.percent(report.summary.firstTryAccuracy)}
              note={t.accuracyHelp}
            />
          </View>

          <Text variant="heading">{t.worlds}</Text>
          {report.worlds.map((w) => {
            const world = getWorld(w.worldId);
            const color = worldColors[w.worldId]?.primary ?? colors.primary;
            return (
              <Card key={w.worldId} style={styles.world}>
                <View style={styles.worldTop}>
                  <Text
                    variant="bodyStrong"
                    color={worldColors[w.worldId]?.ink ?? color}
                    style={styles.flex}
                  >
                    {worldArt[w.worldId]?.emoji ?? '🌍'} {world?.name ?? w.worldId}
                  </Text>
                  <Text variant="caption">{t.worldStars(w.stars, w.starsTotal)}</Text>
                </View>
                <ProgressBar
                  value={w.lessonsTotal ? w.lessonsCompleted / w.lessonsTotal : 0}
                  color={color}
                  height={10}
                  label={t.worldLine(w.lessonsCompleted, w.lessonsTotal)}
                  style={styles.bar}
                />
                <Text variant="caption" color="textMuted">
                  {t.worldLine(w.lessonsCompleted, w.lessonsTotal)}
                  {w.firstTryAccuracy == null
                    ? ''
                    : ` · ${t.percent(w.firstTryAccuracy)} ${t.accuracy.toLowerCase()}`}
                </Text>
              </Card>
            );
          })}

          <Text variant="heading">{t.skills}</Text>
          <Card style={styles.skills}>
            {!report.skills.strongest.length && !report.skills.needsPractice.length ? (
              <Text color="textMuted">
                {report.summary.answered ? t.noneToPractise : t.skillsNotYet}
              </Text>
            ) : (
              <>
                <SkillList title={`💪 ${t.strongest}`} skills={report.skills.strongest} />
                <SkillList title={`🌱 ${t.needsPractice}`} skills={report.skills.needsPractice} />
              </>
            )}
          </Card>

          <Text variant="heading">{t.recent}</Text>
          {report.recent.length ? (
            <Card style={styles.recent}>
              {report.recent.map((r, i) => (
                <View
                  key={`${r.lessonId}-${r.finishedAt}`}
                  style={[styles.recentRow, i > 0 && styles.divider]}
                >
                  <View style={styles.flex}>
                    <Text variant="bodyStrong">{getLesson(r.lessonId)?.title ?? r.lessonId}</Text>
                    <Text variant="caption" color="textMuted">
                      {formatWhen(r.finishedAt)} · {t.recentLine(r.minutes, r.firstTryAccuracy)}
                    </Text>
                  </View>
                  <Text accessibilityLabel={`${r.stars} stars`}>{'⭐'.repeat(r.stars)}</Text>
                </View>
              ))}
            </Card>
          ) : (
            <Text color="textMuted">{t.noneYet}</Text>
          )}
        </>
      ) : null}
    </Screen>
  );
}

function Tile({ label, value, note }) {
  return (
    <Card style={styles.tile}>
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
      <Text variant="heading">{value}</Text>
      {note ? (
        <Text variant="caption" color="textMuted">
          {note}
        </Text>
      ) : null}
    </Card>
  );
}

function SkillList({ title, skills }) {
  if (!skills.length) return null;
  return (
    <View style={styles.skillList}>
      <Text variant="bodyStrong">{title}</Text>
      {skills.map((s) => (
        <View key={s.tag} style={styles.skillRow}>
          <Text style={styles.flex}>{s.name}</Text>
          <Text variant="caption" color="textMuted">
            {t.skillLine(s.accuracy, s.answered)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** "Today, 4:05 PM" style, in the phone's own time zone and language. */
function formatWhen(iso) {
  const d = new Date(iso);
  try {
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    marginHorizontal: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    width: '48%',
    padding: spacing.md,
    gap: 2,
  },
  world: {
    gap: spacing.xs,
  },
  worldTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  // ProgressBar grows to fill a row; in this column it takes its own height.
  bar: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  skills: {
    gap: spacing.md,
  },
  skillList: {
    gap: spacing.xs,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recent: {
    paddingVertical: spacing.sm,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
