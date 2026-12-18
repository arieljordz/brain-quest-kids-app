import { Component, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, Card, Text } from '../components';
import { playSound } from '../audio';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';
import { Pip } from '../art/Characters';
import Celebration from './Celebration';
import {
  CORRECT,
  WRONG,
  activitySpeech,
  answer,
  feedbackFor,
  initialAttempt,
  resultOf,
  revealSpeech,
  stimulusVariant,
} from './logic';
import ReadAloud from './ReadAloud';
import { getActivityType } from './registry';
import Tile from './Tile';

const PRAISE = strings.activity.praise;

/**
 * Plays one activity: prompt with read-aloud, the type's screen, and feedback (GDD §5.3).
 * Calls onComplete(result) when the child taps Next: { activityId, correct, tries, hintShown,
 * revealed } or { activityId, skipped: true } for an activity the app can't show.
 *
 * Give it `key={activity.id}` so each activity starts fresh.
 */
export default function ActivityPlayer({ activity, onComplete }) {
  const type = getActivityType(activity);
  if (!type) return <Fallback activity={activity} onComplete={onComplete} />;
  return (
    <RendererBoundary fallback={<Fallback activity={activity} onComplete={onComplete} />}>
      <Player activity={activity} type={type} onComplete={onComplete} />
    </RendererBoundary>
  );
}

function Player({ activity, type, onComplete }) {
  // Shuffled once per activity, so choices don't jump around between tries.
  const view = useMemo(() => type.prepare(activity), [type, activity]);
  const [attempt, setAttempt] = useState(initialAttempt);
  const feedback = feedbackFor(attempt);
  const done = attempt.status !== 'answering';
  const [praise, setPraise] = useState(null);

  // Screens call this with the child's answer and get back CORRECT, WRONG or PROGRESS, so
  // multi-step screens know whether to lock a piece in place or bounce it back.
  const onAnswer = (response) => {
    const result = type.evaluate(activity, response);
    // A different word of praise each time.
    if (result === CORRECT) setPraise(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    playSound(result === CORRECT ? 'correct' : result === WRONG ? 'wrong' : 'tap');
    setAttempt((s) => answer(s, response, result));
    return result;
  };

  return (
    <View style={styles.player}>
      <View style={styles.promptRow}>
        <Text variant="title" style={styles.promptText}>
          {activity.prompt.text}
        </Text>
        <ReadAloud parts={activitySpeech(activity, view)} />
      </View>

      {activity.stimulus ? (
        <Card style={styles.stimulus}>
          <Tile
            tile={activity.stimulus}
            contentId={activity.id}
            textVariant={stimulusVariant(activity.stimulus)}
            imageSize={140}
            bigEmoji
          />
        </Card>
      ) : null}

      <type.Component
        activity={activity}
        view={view}
        status={attempt.status}
        wrongResponses={attempt.wrongResponses}
        onAnswer={onAnswer}
      />

      <View style={styles.feedbackArea} accessibilityLiveRegion="polite">
        {feedback === 'tryAgain' ? (
          <Message key={`try-${attempt.wrongTries}`} icon="🤔" text={strings.activity.tryAgain} />
        ) : null}
        {feedback === 'hint' ? (
          <Message
            icon={<Pip size={52} bob />}
            title={strings.activity.pipSays}
            text={activity.hint}
            speech={activity.hint}
            tone="hint"
          />
        ) : null}
        {feedback === 'correct' ? <Message icon="🎉" text={praise} tone="success" big /> : null}
        {feedback === 'revealed' ? (
          <RevealedAnswer activity={activity} tile={type.answerTile(activity)} />
        ) : null}
      </View>

      {done ? (
        <Animated.View entering={FadeInDown.delay(250)}>
          <Button
            title={strings.activity.next}
            icon="➜"
            onPress={() => onComplete?.(resultOf(activity, attempt))}
          />
        </Animated.View>
      ) : null}

      {feedback === 'correct' ? <Celebration /> : null}
    </View>
  );
}

function RevealedAnswer({ activity, tile }) {
  const said = revealSpeech(activity, tile);
  // Screens that show the solution themselves (matching, drag and drop) have no answer tile.
  const title = tile ? strings.activity.theAnswerIs : strings.activity.hereItIs;
  return (
    <Message
      icon="💡"
      title={title}
      tone="reveal"
      speech={[title, said, activity.explanation].filter(Boolean).join(' ')}
    >
      {tile ? (
        <Tile tile={tile} contentId={activity.id} textVariant="title" imageSize={56} />
      ) : null}
      {activity.explanation ? <Text>{activity.explanation}</Text> : null}
      <Text variant="caption" color="textMuted">
        {strings.activity.keepGoing}
      </Text>
    </Message>
  );
}

const TONES = {
  neutral: { bg: colors.surface, border: colors.border },
  hint: { bg: colors.accentSoft, border: colors.accent },
  success: { bg: '#E3F7EC', border: colors.success },
  reveal: { bg: colors.primarySoft, border: colors.primary },
};

function Message({ icon, title, text, speech, tone = 'neutral', big, children }) {
  const t = TONES[tone];
  return (
    <Animated.View
      entering={FadeInDown.springify().damping(14)}
      style={[styles.message, { backgroundColor: t.bg, borderColor: t.border }]}
    >
      {typeof icon === 'string' ? (
        <Text style={big ? styles.iconBig : styles.icon}>{icon}</Text>
      ) : (
        icon
      )}
      <View style={styles.messageBody}>
        {title ? <Text variant="bodyStrong">{title}</Text> : null}
        {text ? <Text variant={big ? 'title' : 'body'}>{text}</Text> : null}
        {children}
      </View>
      {speech ? <ReadAloud parts={[speech]} size={48} /> : null}
    </Animated.View>
  );
}

/** Shown for an activity type the app can't play yet, or if its screen crashes. */
function Fallback({ activity, onComplete }) {
  return (
    <Card style={styles.fallback}>
      <Text style={styles.iconBig}>🧩</Text>
      <Text variant="heading" align="center">
        {strings.activity.notReadyTitle}
      </Text>
      <Text align="center" color="textMuted">
        {strings.activity.notReadyBody}
      </Text>
      <Button
        title={strings.activity.skip}
        icon="➜"
        variant="secondary"
        onPress={() => onComplete?.({ activityId: activity?.id ?? null, skipped: true })}
      />
    </Card>
  );
}

/** Keeps a broken activity from taking down the whole lesson. */
class RendererBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // Content or code bug: the child sees the fallback; developers see it in the console.
    if (__DEV__) console.warn('Activity failed to render:', error?.message);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const styles = StyleSheet.create({
  player: {
    gap: spacing.lg,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  promptText: {
    flex: 1,
  },
  stimulus: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  feedbackArea: {
    minHeight: 72,
    justifyContent: 'center',
  },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  messageBody: {
    flex: 1,
    gap: spacing.xs,
  },
  icon: {
    fontSize: 30,
    lineHeight: 38,
  },
  iconBig: {
    fontSize: 44,
    lineHeight: 54,
  },
  fallback: {
    alignItems: 'center',
    gap: spacing.md,
  },
});
