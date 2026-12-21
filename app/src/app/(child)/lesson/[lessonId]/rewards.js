import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import Celebration from '../../../../activities/Celebration';
import { Button, Card, Screen, Text, XpBar } from '../../../../components';
import { getPlayedLesson, getWorld, worldIdOf } from '../../../../content';
import LessonNotFound from '../../../../lesson/LessonNotFound';
import QuestComplete from '../../../../quests/QuestComplete';
import BadgeUnlocked from '../../../../trophies/BadgeUnlocked';
import { levelProgress, shouldCelebrate } from '../../../../lesson/progress';
import { useLessonStore } from '../../../../stores/lessonStore';
import { useProgressStore } from '../../../../stores/progressStore';
import strings from '../../../../strings';
import { colors, radius, spacing, worldColors } from '../../../../theme';
import { playSound, useWorldMusic } from '../../../../audio';

const t = strings.rewards;
const START_DELAY = 500;
const COUNT_MS = 1200;

// G6 Rewards: the XP bar filling, then any quest-complete, badge and level-up
// celebrations, one after another (GDD §5, §8, §10, §11).
export default function LessonRewards() {
  const { lessonId } = useLocalSearchParams();
  useWorldMusic(worldIdOf(lessonId));
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const start = useLessonStore((s) => s.start);
  // As it was when this screen opened: "Play again" resets the lesson store.
  const [{ lessonId: playedId, outcome }] = useState(() => useLessonStore.getState());
  // Read once, so the celebration doesn't vanish when it marks itself as shown.
  const [celebrate] = useState(() =>
    shouldCelebrate(outcome, useProgressStore.getState().progress?.celebratedLevel),
  );
  // The celebrations to play after the counting: each quest completed, each badge, then a new
  // level.
  const [overlays] = useState(() => [
    ...(outcome?.quests ?? []).map((quest) => ({ type: 'quest', quest })),
    ...(outcome?.achievements ?? []).map((badge) => ({ type: 'badge', badge })),
    ...(celebrate ? [{ type: 'level' }] : []),
  ]);
  const [step, setStep] = useState(-1);
  const overlay = overlays[step];

  const lesson = getPlayedLesson(lessonId);
  const ready = Boolean(lesson) && Boolean(outcome) && playedId === lesson?.id;

  // After the bar has filled, start the celebrations.
  useEffect(() => {
    if (!ready || !overlays.length) return undefined;
    const timer = setTimeout(() => setStep(0), reduceMotion ? 300 : START_DELAY + COUNT_MS + 300);
    return () => clearTimeout(timer);
  }, [ready, overlays, reduceMotion]);

  // A chime as the XP bar starts to fill.
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => playSound('coin'), reduceMotion ? 0 : START_DELAY);
    return () => clearTimeout(timer);
  }, [ready, reduceMotion]);

  // Each celebration has its sound: a sparkle for quests and badges, a fanfare for a new level.
  useEffect(() => {
    if (overlay) playSound(overlay.type === 'level' ? 'levelup' : 'unlock');
  }, [overlay]);

  // The level-up is marked as shown when it opens, so it's never shown twice for one level.
  useEffect(() => {
    if (overlay?.type === 'level') {
      useProgressStore.getState().markCelebrated(outcome.levelUp.to);
    }
  }, [overlay, outcome]);

  if (!lesson) return <LessonNotFound />;
  if (!ready) return <Redirect href={`/map/${lesson.worldId}`} />;

  const color = worldColors[lesson.worldId]?.primary ?? colors.primary;
  const ink = worldColors[lesson.worldId]?.ink ?? colors.primaryDark;
  const guide = getWorld(lesson.worldId)?.guide;
  const totalXp = outcome.totalXp ?? outcome.xp;
  const after = levelProgress(outcome.xpBefore + totalXp);
  const { activities, completion } = outcome.breakdown;

  const playAgain = () => {
    start(lesson.id);
    router.replace(`/lesson/${lesson.id}/play`);
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <Text variant="title" align="center">
        {t.title}
      </Text>

      <View style={styles.totals}>
        <Animated.View entering={ZoomIn.delay(150).springify().damping(12)} style={styles.total}>
          <Text variant="display" color="primary">
            {t.xp(totalXp)}
          </Text>
        </Animated.View>
      </View>

      <Card style={styles.card}>
        <XpBar
          fromXp={outcome.xpBefore}
          toXp={outcome.xpBefore + totalXp}
          delay={START_DELAY}
          duration={COUNT_MS}
          color={color}
        />
        <Text variant="caption" color="textMuted" align="center">
          {t.xpToGo(after.xpForNextLevel - after.xpIntoLevel)}
        </Text>
      </Card>

      <Animated.View entering={FadeInDown.delay(400)}>
        <Card style={styles.breakdown}>
          <Line label={t.fromActivities} xp={activities} />
          <Line label={outcome.firstTime ? t.lessonDone : t.lessonReplayed} xp={completion} />
          {outcome.newStars > 0 ? <Line label={`⭐ ${t.newStars(outcome.newStars)}`} /> : null}
          {(outcome.quests ?? []).map((q) => (
            <Line key={q.id} label={`📜 ${t.questDone(q.title)}`} xp={q.rewards?.xp} />
          ))}
          {(outcome.achievements ?? []).map((a) => (
            <Line key={a.id} label={`🏅 ${t.badgeDone(a.name)}`} />
          ))}
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(700)} style={styles.actions}>
        <Button
          title={strings.lesson.backToMap}
          icon="🗺️"
          onPress={() => router.dismissTo(`/map/${lesson.worldId}`)}
          style={{ backgroundColor: ink, borderColor: ink }}
        />
        <Button
          title={strings.lesson.playAgain}
          icon="🔁"
          variant="secondary"
          onPress={playAgain}
        />
      </Animated.View>

      <QuestComplete
        quest={overlay?.type === 'quest' ? overlay.quest : null}
        guideId={guide?.id}
        guideName={guide?.name}
        onClose={() => setStep((n) => n + 1)}
      />
      <BadgeUnlocked
        badge={overlay?.type === 'badge' ? overlay.badge : null}
        onClose={() => setStep((n) => n + 1)}
      />
      <LevelUp
        visible={overlay?.type === 'level'}
        level={outcome.levelUp?.to}
        onClose={() => setStep((n) => n + 1)}
      />
    </Screen>
  );
}

function Line({ label, xp }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      {xp ? <Text variant="bodyStrong">{t.xp(xp)}</Text> : null}
    </View>
  );
}

function LevelUp({ visible, level, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View entering={ZoomIn.duration(220)}>
          <Card style={styles.levelUp}>
            <Text
              style={styles.levelUpIcon}
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              🏆
            </Text>
            <Text variant="display" align="center" accessibilityRole="header">
              {t.levelUpTitle}
            </Text>
            <Text variant="heading" align="center">
              {t.levelUpBody(level)}
            </Text>
            <Button title={t.levelUpButton} icon="🎉" onPress={onClose} />
          </Card>
        </Animated.View>
        {visible ? <Celebration confetti /> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  totals: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  total: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  card: {
    gap: spacing.md,
  },
  breakdown: {
    gap: spacing.sm,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  lineLabel: {
    flex: 1,
  },
  actions: {
    gap: spacing.md,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  levelUp: {
    alignItems: 'stretch',
    gap: spacing.md,
  },
  levelUpIcon: {
    fontSize: 64,
    lineHeight: 76,
    textAlign: 'center',
  },
});
