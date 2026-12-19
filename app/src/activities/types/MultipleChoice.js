import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Text } from '../../components';
import strings from '../../strings';
import { colors, radius, shadow, spacing } from '../../theme';
import { speechOf } from '../logic';
import Tile from '../Tile';

// Choices are big cards: at least 96 dp tall, well over the 64 dp child minimum (SRS §10). Sentence
// choices sit one per row and are 72 dp tall, so three of them still fit under a reading passage.
const CHOICE_HEIGHT = 96;
const ROW_HEIGHT = 72;

/**
 * How the choices are laid out, from the longest text: short answers in a grid in big type, longer
 * ones in smaller type, and sentences (grade 3–4 reading, Phase 6.3a) one per row.
 */
export function choiceLayout(choices) {
  const longest = Math.max(0, ...choices.map((c) => [...(c.text ?? '')].length));
  if (longest > 16) return { cell: 'row', textVariant: 'heading' };
  return {
    cell: choices.length === 2 ? 'wide' : 'grid',
    textVariant: longest > 8 ? 'title' : 'display',
  };
}

/**
 * multiple_choice: tap the right answer from 2–4 shuffled choices (`view.choices`).
 * A wrong pick shakes and is marked ✖ until the next pick. Wrong choices stay tappable: crossing
 * them out would leave a 3-choice question with only the answer after 2 tries, so the hint and
 * "show the answer" steps (GDD §5.3) would never happen.
 */
export default function MultipleChoice({ activity, view, status, wrongResponses, onAnswer }) {
  const answering = status === 'answering';
  const lastWrong = answering ? wrongResponses[wrongResponses.length - 1] : undefined;
  const layout = choiceLayout(view.choices);
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {view.choices.map((choice) => {
        const isAnswer = choice.id === activity.answer;
        let state = 'idle';
        if (isAnswer && status === 'correct') state = 'correct';
        else if (isAnswer && status === 'revealed') state = 'answer';
        else if (choice.id === lastWrong) state = 'wrong';
        return (
          <Choice
            key={choice.id}
            choice={choice}
            activityId={activity.id}
            state={state}
            // Changes on every wrong try, so picking the same wrong choice again shakes again.
            shakeKey={state === 'wrong' ? wrongResponses.length : 0}
            layout={layout}
            disabled={!answering}
            onPress={() => onAnswer(choice.id)}
          />
        );
      })}
    </View>
  );
}

const STATE_STYLES = {
  idle: { bg: colors.surface, border: colors.border, icon: null },
  wrong: { bg: '#FDECEC', border: colors.error, icon: '✖️' },
  correct: { bg: '#E3F7EC', border: colors.success, icon: '✔️' },
  answer: { bg: '#E3F7EC', border: colors.success, icon: '👉' },
};

function Choice({ choice, activityId, state, shakeKey, layout, disabled, onPress }) {
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { scale: scale.get() }],
  }));

  // Gentle shake on a wrong pick; a happy bounce for the right answer.
  useEffect(() => {
    if (reduceMotion) return;
    if (state === 'wrong') {
      x.set(
        withSequence(
          withTiming(-10, { duration: 60 }),
          withTiming(10, { duration: 80 }),
          withTiming(-6, { duration: 80 }),
          withTiming(6, { duration: 80 }),
          withTiming(0, { duration: 60 }),
        ),
      );
    } else if (state === 'correct' || state === 'answer') {
      scale.set(withSequence(withSpring(1.08, { damping: 6 }), withSpring(1, { damping: 10 })));
    }
  }, [state, shakeKey, reduceMotion, x, scale]);

  const s = STATE_STYLES[state];
  const spoken = speechOf(choice);
  const stateLabel =
    state === 'wrong'
      ? strings.activity.choiceWrong
      : state === 'idle'
        ? ''
        : strings.activity.choiceRight;

  return (
    <Animated.View style={[CELL_STYLES[layout.cell], animated]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={[spoken, stateLabel].filter(Boolean).join(', ')}
        accessibilityState={{ disabled, checked: state === 'correct' }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.choice,
          layout.cell === 'row' && styles.choiceRow,
          { backgroundColor: s.bg, borderColor: s.border },
          state === 'wrong' && styles.dimmed,
          pressed && styles.pressed,
        ]}
      >
        <Tile tile={choice} contentId={activityId} textVariant={layout.textVariant} bigEmoji />
        {s.icon ? (
          <Text style={styles.badge} accessibilityElementsHidden importantForAccessibility="no">
            {s.icon}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
  },
  cell: {
    width: '47%',
  },
  cellWide: {
    flex: 1,
  },
  cellRow: {
    width: '100%',
  },
  choice: {
    minHeight: CHOICE_HEIGHT,
    borderRadius: radius.md,
    borderWidth: 3,
    borderBottomWidth: 6,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  choiceRow: {
    minHeight: ROW_HEIGHT,
    paddingHorizontal: spacing.lg,
  },
  dimmed: {
    opacity: 0.6,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  badge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.sm,
    fontSize: 20,
  },
});

const CELL_STYLES = { grid: styles.cell, wide: styles.cellWide, row: styles.cellRow };
