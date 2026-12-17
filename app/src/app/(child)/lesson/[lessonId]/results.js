import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import Celebration from '../../../../activities/Celebration';
import ReadAloud from '../../../../activities/ReadAloud';
import { Button, Card, Screen, Text } from '../../../../components';
import { getLesson, getWorld } from '../../../../content';
import LessonNotFound from '../../../../lesson/LessonNotFound';
import { lessonResults } from '../../../../lesson/logic';
import { useLessonStore } from '../../../../stores/lessonStore';
import strings from '../../../../strings';
import { colors, guideArt, spacing, worldColors } from '../../../../theme';

const t = strings.lesson;

// G5 Lesson results: stars and a message from the guide (GDD §6). Rewards follow in 2.4 (G6).
export default function LessonResults() {
  const { lessonId } = useLocalSearchParams();
  const router = useRouter();
  const start = useLessonStore((s) => s.start);
  // What was played, kept as it was when this screen opened: "Play again" resets the store.
  const [{ lessonId: playedId, finished, attempts }] = useState(() => useLessonStore.getState());

  const lesson = getLesson(lessonId);
  if (!lesson) return <LessonNotFound />;
  // Nothing finished to show (an app restart, a link): go back to the map.
  if (!finished || playedId !== lesson.id) return <Redirect href={`/map/${lesson.worldId}`} />;

  const { stars, firstTry, total } = lessonResults(attempts);
  const guide = getWorld(lesson.worldId)?.guide;
  const color = worldColors[lesson.worldId]?.primary ?? colors.primary;
  const message = t.starMessages[stars];

  const playAgain = () => {
    start(lesson.id);
    router.replace(`/lesson/${lesson.id}/play`);
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <Text variant="title" align="center">
        {lesson.title}
      </Text>

      <View style={styles.stars} accessible accessibilityLabel={t.stars(stars)}>
        {[1, 2, 3].map((n) => (
          <Animated.View
            key={n}
            entering={ZoomIn.delay(300 + n * 350)
              .springify()
              .damping(10)}
          >
            <Text style={[styles.star, n > stars && styles.starEmpty]}>⭐</Text>
          </Animated.View>
        ))}
      </View>

      <Animated.View entering={FadeInDown.delay(1500)}>
        <Text variant="heading" align="center">
          {t.firstTry(firstTry, total)}
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(1800)}>
        <Card style={styles.guideCard}>
          <View style={[styles.guide, { backgroundColor: color }]}>
            <Text
              style={styles.guideArt}
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              {guideArt[guide?.id] ?? '🧭'}
            </Text>
          </View>
          <View style={styles.guideText}>
            {guide ? (
              <Text variant="caption" color="textMuted">
                {t.guideSays(guide.name)}
              </Text>
            ) : null}
            <Text variant="bodyStrong">{message}</Text>
          </View>
          <ReadAloud parts={[t.firstTry(firstTry, total), message]} size={48} />
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(2100)} style={styles.actions}>
        <Button
          title={t.backToMap}
          icon="🗺️"
          onPress={() => router.dismissTo(`/map/${lesson.worldId}`)}
          style={{ backgroundColor: color, borderColor: color }}
        />
        <Button title={t.playAgain} icon="🔁" variant="secondary" onPress={playAgain} />
      </Animated.View>

      {stars === 3 ? <Celebration /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.xl,
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  star: {
    fontSize: 64,
    lineHeight: 76,
  },
  // Earned stars are full colour; the others are faded, and the label says the count.
  starEmpty: {
    opacity: 0.2,
  },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  guide: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideArt: {
    fontSize: 32,
    lineHeight: 40,
  },
  guideText: {
    flex: 1,
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.md,
  },
});
