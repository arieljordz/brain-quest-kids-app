import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import ActivityPlayer from '../../../../activities/ActivityPlayer';
import { stopSpeaking } from '../../../../activities/ReadAloud';
import { Button, Card, Screen, Text } from '../../../../components';
import { getLesson } from '../../../../content';
import LessonNotFound from '../../../../lesson/LessonNotFound';
import { progressOf } from '../../../../lesson/logic';
import { useLessonStore } from '../../../../stores/lessonStore';
import { useProgressStore } from '../../../../stores/progressStore';
import { useSessionStore } from '../../../../stores/sessionStore';
import strings from '../../../../strings';
import { colors, radius, spacing, touch, worldColors } from '../../../../theme';

const t = strings.lesson;

// G4 Lesson runner: one activity at a time with a progress bar and a way out (GDD §6).
export default function LessonPlay() {
  const { lessonId } = useLocalSearchParams();
  const router = useRouter();
  const store = useLessonStore();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const childId = useSessionStore((s) => s.activeChild?.id);

  const lesson = getLesson(lessonId);
  const playing = Boolean(lesson) && store.lessonId === lesson.id;

  // Back button, back gesture or anything else that would close the lesson asks first.
  usePreventRemove(playing && !store.finished && !leaving, () => setConfirmLeave(true));

  // Runs after the prevention above has been lifted for the new state.
  useEffect(() => {
    if (!lesson) return;
    if (store.finished && store.lessonId === lesson.id) {
      // Rewards are given exactly once per run, here, before any screen shows them.
      const run = useLessonStore.getState();
      if (!run.outcome && childId) {
        run.setOutcome(useProgressStore.getState().applyLesson(childId, lesson.id, run.attempts));
      }
      router.replace(`/lesson/${lesson.id}/results`);
    } else if (leaving) {
      router.dismissTo(`/map/${lesson.worldId}`);
    }
  }, [store.finished, store.lessonId, leaving, lesson, router, childId]);

  // Leaving mid-lesson throws the attempt away.
  useEffect(
    () => () => {
      stopSpeaking();
      if (!useLessonStore.getState().finished) useLessonStore.getState().discard();
    },
    [],
  );

  if (!lesson) return <LessonNotFound />;
  // Opened without starting (an app restart, a link): start from the intro.
  if (!playing) return <Redirect href={`/lesson/${lesson.id}`} />;

  const total = lesson.activities.length;
  const activity = lesson.activities[store.index];
  const color = worldColors[lesson.worldId]?.primary ?? colors.primary;

  return (
    <Screen scroll>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => setConfirmLeave(true)}
          accessibilityRole="button"
          accessibilityLabel={t.leave}
          hitSlop={(touch.child - 48) / 2}
          style={({ pressed }) => [styles.exit, pressed && styles.pressed]}
        >
          <Text style={styles.exitIcon}>✕</Text>
        </Pressable>
        <ProgressBar
          value={progressOf(store.index, total)}
          color={color}
          label={t.progressLabel(Math.min(store.index + 1, total), total)}
        />
        <Text variant="bodyStrong" style={styles.count}>
          {t.progress(Math.min(store.index + 1, total), total)}
        </Text>
      </View>

      {activity ? (
        <ActivityPlayer key={activity.id} activity={activity} onComplete={store.record} />
      ) : null}

      <LeaveDialog
        visible={confirmLeave}
        onStay={() => setConfirmLeave(false)}
        onLeave={() => {
          stopSpeaking();
          setConfirmLeave(false);
          setLeaving(true);
        }}
      />
    </Screen>
  );
}

function ProgressBar({ value, color, label }) {
  const width = useSharedValue(value);
  useEffect(() => {
    width.set(withTiming(value, { duration: 400 }));
  }, [value, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.get() * 100}%` }));

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

function LeaveDialog({ visible, onStay, onLeave }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onStay}>
      <View style={styles.overlay}>
        <Card style={styles.dialog}>
          <Text
            style={styles.dialogIcon}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            🚪
          </Text>
          <Text variant="heading" align="center" accessibilityRole="header">
            {t.leaveTitle}
          </Text>
          <Text align="center" color="textMuted">
            {t.leaveBody}
          </Text>
          {/* Staying is the big, easy choice. */}
          <Button title={t.keepPlaying} icon="▶️" onPress={onStay} />
          <Button title={t.leaveYes} variant="secondary" size="compact" onPress={onLeave} />
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  exit: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.7,
  },
  exitIcon: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    color: colors.textMuted,
  },
  track: {
    flex: 1,
    height: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  count: {
    minWidth: 48,
    textAlign: 'right',
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    gap: spacing.md,
    alignItems: 'stretch',
  },
  dialogIcon: {
    fontSize: 44,
    lineHeight: 54,
    textAlign: 'center',
  },
});
