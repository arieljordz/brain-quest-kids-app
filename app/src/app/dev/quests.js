import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { Button, Card, Screen, Text } from '../../components';
import { ACHIEVEMENTS } from '../../achievements';
import { applyLessonRun } from '../../lesson/progress';
import QuestCard from '../../quests/QuestCard';
import QuestComplete from '../../quests/QuestComplete';
import { questStatus } from '../../quests/logic';
import BadgeUnlocked from '../../trophies/BadgeUnlocked';
import { colors, guideArt, spacing, worldColors } from '../../theme';

// A pretend world of 4 lessons with one quest of each kind. Nothing here is saved.
const WORLD = {
  id: 'dev',
  guide: { id: 'professor-hoot', name: 'Professor Hoot' },
  lessons: ['dev.l01', 'dev.l02', 'dev.l03', 'dev.l04'].map((id) => ({ id })),
};
const QUESTS = [
  {
    id: 'dev.q1',
    title: 'Light Two Crystals',
    story: 'Can you light up two crystals for me?',
    completeText: 'Two crystals glowing! Hoo-ray!',
    goal: { type: 'complete_lessons', count: 2 },
    rewards: { xp: 50, coins: 30 },
  },
  {
    id: 'dev.q2',
    title: 'Two Perfect Lessons',
    story: 'Get three stars on two lessons.',
    completeText: 'Perfect, and perfect again!',
    goal: { type: 'perfect_lessons', count: 2 },
    rewards: { xp: 50, coins: 30 },
  },
  {
    id: 'dev.q3',
    title: 'The Whole Test World',
    story: 'Light every crystal in the test world.',
    completeText: 'Every crystal shines! Take my spectacles.',
    goal: { type: 'complete_world' },
    rewards: { xp: 50, coins: 30, itemId: 'item.accessory.hoots-spectacles' },
  },
];
const PERFECT = Array(8).fill({ correct: true, tries: 1 });
const ONE_STAR = [
  ...Array(4).fill({ correct: true, tries: 1 }),
  ...Array(4).fill({ correct: false, tries: 3 }),
];

// D3 Quest test (development builds only): finish pretend lessons and watch quests complete and
// badges unlock, with the real reward rules.
export default function DevQuests() {
  const [progress, setProgress] = useState(undefined);
  const [queue, setQueue] = useState([]);
  const [lastLine, setLastLine] = useState('');

  if (!__DEV__) return <Redirect href="/" />;

  const lessons = progress?.lessons ?? {};
  const next =
    WORLD.lessons.find((l) => !lessons[l.id])?.id ?? WORLD.lessons[WORLD.lessons.length - 1].id;
  const bestStars = Object.fromEntries(Object.entries(lessons).map(([id, l]) => [id, l.bestStars]));
  const statuses = questStatus(WORLD, QUESTS, bestStars, progress?.quests);
  const color = worldColors.numeria.primary;

  const finish = (lessonId, attempts) => {
    const world = { lessonIds: WORLD.lessons.map((l) => l.id), quests: QUESTS };
    const result = applyLessonRun(progress, lessonId, attempts, world, Date.now(), {
      achievements: ACHIEVEMENTS,
      worlds: [{ id: WORLD.id, lessonIds: world.lessonIds }],
      isShopItem: () => false,
    });
    setProgress(result.progress);
    setQueue([
      ...result.outcome.quests.map((quest) => ({ quest })),
      ...result.outcome.achievements.map((badge) => ({ badge })),
    ]);
    setLastLine(
      `${lessonId}: ${result.outcome.stars}⭐, +${result.outcome.xp} XP, +${result.outcome.coins} coins` +
        (result.outcome.quests.length
          ? `, quests +${result.outcome.questXp} XP +${result.outcome.questCoins} coins`
          : ''),
    );
  };

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: 'Quest test' }} />
      <Card style={styles.card}>
        <Text variant="bodyStrong">
          XP {progress?.xp ?? 0} · Coins {progress?.coins ?? 0} · Items{' '}
          {(progress?.items ?? []).length} · Badges{' '}
          {Object.keys(progress?.achievements ?? {}).length}
        </Text>
        <Text variant="caption" color="textMuted">
          Lessons:{' '}
          {WORLD.lessons
            .map((l, i) => `${i + 1}:${'⭐'.repeat(lessons[l.id]?.bestStars ?? 0) || '–'}`)
            .join('  ')}
        </Text>
        {lastLine ? <Text variant="caption">{lastLine}</Text> : null}
      </Card>
      <View style={styles.row}>
        <Button
          title="Next ⭐⭐⭐"
          size="compact"
          style={styles.flex}
          onPress={() => finish(next, PERFECT)}
        />
        <Button
          title="Next ⭐"
          size="compact"
          variant="secondary"
          style={styles.flex}
          onPress={() => finish(next, ONE_STAR)}
        />
      </View>
      <View style={styles.row}>
        <Button
          title="Replay 1 ⭐⭐⭐"
          size="compact"
          variant="secondary"
          style={styles.flex}
          onPress={() => finish('dev.l01', PERFECT)}
        />
        <Button
          title="Reset"
          size="compact"
          variant="ghost"
          style={styles.flex}
          onPress={() => {
            setProgress(undefined);
            setLastLine('');
          }}
        />
      </View>

      {statuses.map((s) => (
        <QuestCard
          key={s.quest.id}
          status={s}
          guideIcon={guideArt['professor-hoot']}
          color={color}
        />
      ))}

      <QuestComplete
        quest={queue[0]?.quest ?? null}
        guideIcon={guideArt['professor-hoot']}
        guideName={WORLD.guide.name}
        onClose={() => setQueue((q) => q.slice(1))}
      />
      <BadgeUnlocked badge={queue[0]?.badge ?? null} onClose={() => setQueue((q) => q.slice(1))} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
});
