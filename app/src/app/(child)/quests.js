import { StyleSheet, View } from 'react-native';
import { Card, Screen, Text } from '../../components';
import { getQuests, listWorlds } from '../../content';
import QuestCard from '../../quests/QuestCard';
import { COMING_SOON, questStatus } from '../../quests/logic';
import { useBestStars, useChildProgress } from '../../stores/progressStore';
import { useSessionStore } from '../../stores/sessionStore';
import strings from '../../strings';
import { Guide } from '../../art/Characters';
import { colors, spacing, worldColors } from '../../theme';

const t = strings.quests;

// G7 Quest log: each open world's quests, the ones to do first, then the completed ones.
export default function Quests() {
  const child = useSessionStore((s) => s.activeChild);
  const progress = useChildProgress(child?.id);
  const bestStars = useBestStars(child?.id);
  const worlds = listWorlds().filter((w) => !COMING_SOON.has(w.id));

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{t.title}</Text>

      {worlds.map((world) => {
        const statuses = questStatus(world, getQuests(world.id), bestStars, progress.quests);
        const active = statuses.filter((s) => !s.completed);
        const done = statuses.filter((s) => s.completed);
        const color = worldColors[world.id]?.primary ?? colors.primary;
        return (
          <View key={world.id} style={styles.world}>
            <View style={styles.worldHeader}>
              <Guide id={world.guide.id} size={40} />
              <Text
                variant="heading"
                color={worldColors[world.id]?.ink ?? color}
                style={styles.flex}
              >
                {world.name} · {world.guide.name}
              </Text>
            </View>

            {!statuses.length ? (
              <Text color="textMuted">{t.none}</Text>
            ) : !active.length ? (
              <Card>
                <Text variant="bodyStrong" align="center">
                  🏆 {t.allDone(world.guide.name)}
                </Text>
              </Card>
            ) : (
              <>
                <Text variant="bodyStrong" color="textMuted">
                  {t.active}
                </Text>
                {active.map((s) => (
                  <QuestCard key={s.quest.id} status={s} guideId={world.guide.id} color={color} />
                ))}
              </>
            )}

            {done.length ? (
              <>
                <Text variant="bodyStrong" color="textMuted">
                  {t.completed}
                </Text>
                {done.map((s) => (
                  <QuestCard key={s.quest.id} status={s} guideId={world.guide.id} color={color} />
                ))}
              </>
            ) : null}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  worldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  world: {
    gap: spacing.md,
  },
});
