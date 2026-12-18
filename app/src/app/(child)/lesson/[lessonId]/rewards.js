import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import Celebration from '../../../../activities/Celebration';
import { Button, Card, Screen, Text, XpBar } from '../../../../components';
import { getLesson, getWorld, worldIdOf } from '../../../../content';
import LessonNotFound from '../../../../lesson/LessonNotFound';
import QuestComplete from '../../../../quests/QuestComplete';
import BadgeUnlocked from '../../../../trophies/BadgeUnlocked';
import { levelProgress, shouldCelebrate } from '../../../../lesson/progress';
import { useLessonStore } from '../../../../stores/lessonStore';
import { useProgressStore } from '../../../../stores/progressStore';
import { useSessionStore } from '../../../../stores/sessionStore';
import strings from '../../../../strings';
import { colors, radius, spacing, worldColors } from '../../../../theme';
import { playSound, useWorldMusic } from '../../../../audio';

const t = strings.rewards;
const START_DELAY = 500;
const COUNT_MS = 1200;

// G6 Rewards: XP bar filling, coins counting up, then any quest-complete, badge and level-up
// celebrations, one after another (GDD §5, §8, §10, §11).
export default function LessonRewards() {
  const { lessonId } = useLocalSearchParams();
  useWorldMusic(worldIdOf(lessonId));
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const start = useLessonStore((s) => s.start);
  const childId = useSessionStore((s) => s.activeChild?.id);
  // As it was when this screen opened: "Play again" resets the lesson store.
  const [{ lessonId: playedId, outcome }] = useState(() => useLessonStore.getState());
  // Read once, so the celebration doesn't vanish when it marks itself as shown.
  const [celebrate] = useState(() =>
    shouldCelebrate(outcome, useProgressStore.getState().byChild[childId]?.celebratedLevel),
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

  const lesson = getLesson(lessonId);
  const ready = Boolean(lesson) && Boolean(outcome) && playedId === lesson?.id;

  // After the bar and the coins have finished, start the celebrations.
  useEffect(() => {
    if (!ready || !overlays.length) return undefined;
    const timer = setTimeout(() => setStep(0), reduceMotion ? 300 : START_DELAY + COUNT_MS + 300);
    return () => clearTimeout(timer);
  }, [ready, overlays, reduceMotion]);

  // Coins chink as they start counting up.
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
      useProgressStore.getState().markCelebrated(childId, outcome.levelUp.to);
    }
  }, [overlay, childId, outcome]);

  if (!lesson) return <LessonNotFound />;
  if (!ready) return <Redirect href={`/map/${lesson.worldId}`} />;

  const color = worldColors[lesson.worldId]?.primary ?? colors.primary;
  const ink = worldColors[lesson.worldId]?.ink ?? colors.primaryDark;
  const guide = getWorld(lesson.worldId)?.guide;
  const totalXp = outcome.totalXp ?? outcome.xp;
  const totalCoins = outcome.totalCoins ?? outcome.coins;
  const after = levelProgress(outcome.xpBefore + totalXp);
  const { activities, completion, starCoins } = outcome.breakdown;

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
        <Animated.View
          entering={ZoomIn.delay(300).springify().damping(12)}
          style={[styles.total, styles.coinTotal]}
          accessible
          accessibilityLabel={t.coinsLabel(totalCoins)}
        >
          <Text variant="display">🪙 {t.coins(totalCoins)}</Text>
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
        <View style={styles.coinRow}>
          <Text variant="bodyStrong">🪙</Text>
          <CountUp
            from={outcome.coinsBefore}
            to={outcome.coinsBefore + totalCoins}
            delay={START_DELAY}
            duration={COUNT_MS}
          />
        </View>
      </Card>

      <Animated.View entering={FadeInDown.delay(400)}>
        <Card style={styles.breakdown}>
          <Line label={t.fromActivities} xp={activities.xp} coins={activities.coins} />
          <Line
            label={outcome.firstTime ? t.lessonDone : t.lessonReplayed}
            xp={completion.xp}
            coins={completion.coins}
          />
          {outcome.newStars > 0 ? (
            <Line label={`⭐ ${t.newStars(outcome.newStars)}`} coins={starCoins} />
          ) : null}
          {(outcome.quests ?? []).map((q) => (
            <Line
              key={q.id}
              label={`📜 ${t.questDone(q.title)}`}
              xp={q.rewards?.xp}
              coins={q.rewards?.coins}
            />
          ))}
          {(outcome.achievements ?? []).map((a) => (
            <Line
              key={a.id}
              label={`🏅 ${t.badgeDone(a.name)}`}
              xp={a.rewards?.xp}
              coins={a.rewards?.coins}
            />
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

function Line({ label, xp, coins }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      {xp ? <Text variant="bodyStrong">{t.xp(xp)}</Text> : null}
      {coins ? <Text variant="bodyStrong">🪙 {t.coins(coins)}</Text> : null}
    </View>
  );
}

/** A number that counts up from `from` to `to`. Jumps straight there with reduced motion. */
function CountUp({ from, to, delay, duration }) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(reduceMotion ? to : from);

  useEffect(() => {
    if (reduceMotion || from === to) return undefined;
    let frame;
    let startedAt;
    const tick = (now) => {
      startedAt ??= now;
      const p = Math.min(1, Math.max(0, (now - startedAt - delay) / duration));
      setValue(Math.round(from + (to - from) * p));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delay, duration, reduceMotion]);

  return (
    <Text
      variant="heading"
      accessibilityLabel={t.coinsLabel(reduceMotion ? to : value)}
      style={styles.count}
    >
      {reduceMotion ? to : value}
    </Text>
  );
}

function LevelUp({ visible, level, onClose }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View entering={ZoomIn.springify().damping(10)}>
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
  coinTotal: {
    backgroundColor: colors.accentSoft,
  },
  card: {
    gap: spacing.md,
  },
  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  count: {
    minWidth: 48,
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
