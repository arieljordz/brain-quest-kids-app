import { useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, NumberPad, Text } from '../../components';
import { applyKey } from '../../components/NumberPad';
import strings from '../../strings';
import { colors, radius, spacing, touch, typography } from '../../theme';
import { useFeedbackMotion } from '../animations';
import { WRONG } from '../logic';

const t = strings.activity;

/**
 * typing: a short answer. input "number" shows the big number pad (no phone keyboard);
 * input "text" shows the keyboard without autocorrect, so it can't "fix" the child's answer.
 * Matching rules (case, spaces, `accept`) are in logic.js. A wrong answer shakes and clears.
 */
export default function Typing({ activity, status, wrongResponses, onAnswer }) {
  const [value, setValue] = useState('');
  const answering = status === 'answering';
  const isNumber = activity.input === 'number';
  const maxLength = activity.maxLength ?? (isNumber ? 6 : 30);
  const motion = useFeedbackMotion({
    shakeKey: wrongResponses.length,
    bounce: status === 'correct',
  });

  const check = () => {
    if (!value.trim() || !answering) return;
    Keyboard.dismiss();
    if (onAnswer(value) === WRONG) setValue('');
  };

  const boxStyle = [
    styles.box,
    status === 'correct' && styles.boxRight,
    status === 'revealed' && styles.boxDone,
  ];

  return (
    <View style={styles.wrap}>
      <Animated.View style={motion}>
        {isNumber ? (
          <View
            style={boxStyle}
            accessibilityLabel={`${t.yourAnswer}: ${value || t.empty}`}
            accessibilityLiveRegion="polite"
          >
            <Text variant="display">{value || ' '}</Text>
          </View>
        ) : (
          <TextInput
            // Short answers get a small box, so it looks like one letter or word is wanted.
            style={[boxStyle, styles.input, maxLength <= 3 && styles.inputShort]}
            value={value}
            onChangeText={setValue}
            maxLength={maxLength}
            editable={answering}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
            returnKeyType="done"
            onSubmitEditing={check}
            accessibilityLabel={t.yourAnswer}
            placeholder="?"
            placeholderTextColor={colors.textMuted}
          />
        )}
      </Animated.View>

      {isNumber ? (
        <NumberPad
          disabled={!answering}
          onKey={(key) => setValue((v) => applyKey(v, key, maxLength))}
        />
      ) : null}

      {answering ? (
        <Button title={t.check} icon="✔️" onPress={check} disabled={!value.trim()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
  },
  box: {
    alignSelf: 'center',
    minWidth: 160,
    minHeight: 80,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    ...typography.display,
    color: colors.text,
    textAlign: 'center',
    minHeight: Math.max(80, touch.child),
  },
  inputShort: {
    width: 160,
  },
  boxRight: {
    borderColor: colors.success,
    backgroundColor: '#E3F7EC',
  },
  boxDone: {
    borderColor: colors.border,
  },
});
