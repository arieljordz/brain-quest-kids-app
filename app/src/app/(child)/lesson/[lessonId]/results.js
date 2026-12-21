import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import Celebration from '../../../../activities/Celebration';
import ReadAloud from '../../../../activities/ReadAloud';
import { Button, Card, Screen, Text } from '../../../../components';
import { getPlayedLesson, getWorld, worldIdOf } from '../../../../content';
import LessonNotFound from '../../../../lesson/LessonNotFound';
import { takeNudge } from '../../../../lesson/breakNudge';
import { lessonResults } from '../../../../lesson/logic';
import { useLessonStore } from '../../../../stores/lessonStore';
import strings from '../../../../strings';
import { Guide, Pip } from '../../../../art/Characters';
import { colors, spacing, worldColors } from '../../../../theme';
import { playSound, useWorldMusic } from '../../../../audio';

const t = strings.lesson;

// G5 Lesson results: stars and a message from the guide (GDD §6). Rewards come next (G6).
export default function LessonResults() {
  const { lessonId } = useLocalSearchParams();
  useWorldMusic(worldIdOf(lessonId));
  const router = useRouter();
  // What was played, kept as it was when this screen opened: "Play again" resets the store.
  const [{ lessonId: playedId, finished, attempts }] = useState(() => useLessonStore.getState());

  // A chime as each earned star pops in, and a sparkle for all three.
  const earned = finished ? lessonResults(attempts).stars : 0;
  useEffect(() => {
    const timers = [1, 2, 3]
      .filter((n) => n <= earned)
      .map((n) => setTimeout(() => playSound('coin'), 300 + n * 350));
    if (earned === 3) timers.push(setTimeout(() => playSound('unlock'), 1500));
    return () => timers.forEach(clearTimeout);
  }, [earned]);

  // After about 20 minutes of play, Pip suggests a break (decided once, when the screen opens).
  const [nudge] = useState(() => finished && playedId === lessonId && takeNudge());

  const lesson = getPlayedLesson(lessonId);
  if (!lesson) return <LessonNotFound />;
  // Nothing finished to show (an app restart, a link): go back to the map.
  if (!finished || playedId !== lesson.id) return <Redirect href={`/map/${lesson.worldId}`} />;

  const { stars, firstTry, total } = lessonResults(attempts);
  const guide = getWorld(lesson.worldId)?.guide;
  const color = worldColors[lesson.worldId]?.primary ?? colors.primary;
  const ink = worldColors[lesson.worldId]?.ink ?? colors.primaryDark;
  const message = t.starMessages[stars];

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
            <Guide id={guide?.id} size={48} />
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

      {nudge ? (
        <Animated.View entering={FadeInDown.delay(2000)}>
          <Card style={[styles.guideCard, styles.nudge]}>
            <Pip size={56} bob />
            <View style={styles.guideText}>
              <Text variant="caption" color="textMuted">
                {t.pipSays}
              </Text>
              <Text variant="bodyStrong">{t.breakNudge}</Text>
            </View>
            <ReadAloud parts={[t.breakNudge]} size={48} />
          </Card>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(2100)} style={styles.actions}>
        <Button
          title={t.continue}
          icon="➜"
          onPress={() => router.replace(`/lesson/${lesson.id}/rewards`)}
          style={{ backgroundColor: ink, borderColor: ink }}
        />
      </Animated.View>

      {stars === 3 ? <Celebration confetti /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  nudge: {
    backgroundColor: colors.accentSoft,
  },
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
  guideText: {
    flex: 1,
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.md,
  },
});
