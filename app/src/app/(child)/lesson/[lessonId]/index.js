import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import ReadAloud from '../../../../activities/ReadAloud';
import { Button, Card, Screen, Text } from '../../../../components';
import { getLesson, getWorld, useContentUpdates, worldIdOf } from '../../../../content';
import LessonNotFound from '../../../../lesson/LessonNotFound';
import { useLessonStore } from '../../../../stores/lessonStore';
import { useLessonPlayers } from '../../../../stats';
import { formatCount } from '../../../../stats/logic';
import strings from '../../../../strings';
import { Guide } from '../../../../art/Characters';
import { colors, spacing, worldColors } from '../../../../theme';
import { useWorldMusic } from '../../../../audio';

const t = strings.lesson;

// G3 Lesson intro: the world's guide says the goal (GDD §6), then the child taps Start.
export default function LessonIntro() {
  const { lessonId } = useLocalSearchParams();
  useWorldMusic(worldIdOf(lessonId));
  const router = useRouter();
  const start = useLessonStore((s) => s.start);
  const players = useLessonPlayers(lessonId);
  useContentUpdates(); // shows a newer title and goal as soon as they download

  const lesson = getLesson(lessonId);
  if (!lesson) return <LessonNotFound />;

  const world = getWorld(lesson.worldId ?? worldIdOf(lessonId));
  const guide = world?.guide;
  const color = worldColors[lesson.worldId]?.primary ?? colors.primary;
  const ink = worldColors[lesson.worldId]?.ink ?? colors.primaryDark;

  const onStart = () => {
    start(lesson.id);
    router.replace(`/lesson/${lesson.id}/play`);
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <Animated.View entering={ZoomIn.duration(220)} style={styles.hero}>
        <View style={[styles.guide, { backgroundColor: color }]}>
          <Guide id={guide?.id} size={112} />
        </View>
        <Text variant="title" align="center">
          {lesson.title}
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200)}>
        <Card style={styles.goal}>
          <View style={styles.goalText}>
            {guide ? (
              <Text variant="caption" color="textMuted">
                {t.guideSays(guide.name)}
              </Text>
            ) : null}
            <Text variant="heading">{lesson.goal}</Text>
          </View>
          <ReadAloud parts={[lesson.goal]} />
        </Card>
      </Animated.View>

      <Text variant="caption" color="textMuted" align="center">
        {t.about(lesson.activities.length, lesson.estimatedMinutes)}
      </Text>
      {players ? (
        <Text variant="caption" color="textMuted" align="center">
          {t.litBy(formatCount(players))}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Button
          title={strings.game.start}
          icon="▶️"
          onPress={onStart}
          style={{ backgroundColor: ink, borderColor: ink }}
        />
        <Button
          title={strings.game.back}
          variant="ghost"
          size="compact"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/worlds'))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  guide: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  goalText: {
    flex: 1,
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.md,
  },
});
