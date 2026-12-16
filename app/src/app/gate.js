import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Screen, Text } from '../components';
import { MAX_TRIES, newChallenge, safeNext } from '../gate/challenge';
import { useGateStore } from '../stores/gateStore';
import strings from '../strings';
import { colors, radius, spacing, touch } from '../theme';

const t = strings.gate;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

// Parental gate (SRS §8.2). Shown before the parent area and adding, editing or deleting a child.
// Passing it opens the gate for 5 minutes and continues to `next`; 3 wrong answers close it.
export default function ParentalGate() {
  const router = useRouter();
  const { next } = useLocalSearchParams();
  const pass = useGateStore((s) => s.pass);
  const [challenge] = useState(newChallenge);
  const [input, setInput] = useState('');
  const [triesLeft, setTriesLeft] = useState(MAX_TRIES);
  const [wrong, setWrong] = useState(false);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/profiles'));

  const press = (key) => {
    setWrong(false);
    if (key === 'back') setInput((v) => v.slice(0, -1));
    else if (key === 'clear') setInput('');
    else setInput((v) => (v.length < 3 ? v + key : v));
  };

  const submit = () => {
    if (!input) return;
    if (Number(input) === challenge.answer) {
      pass();
      router.replace(safeNext(next));
      return;
    }
    const left = triesLeft - 1;
    if (left <= 0) {
      leave();
      return;
    }
    setTriesLeft(left);
    setWrong(true);
    setInput('');
  };

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.top}>
        <Text variant="title" align="center">
          🔒 {t.title}
        </Text>
        <Text variant="body" color="textMuted" align="center">
          {t.intro}
        </Text>
        <Text variant="heading" align="center" style={styles.question}>
          {t.prompt(challenge.question)}
        </Text>

        <View
          style={[styles.answer, wrong && styles.answerWrong]}
          accessibilityLabel={`${t.answerLabel}: ${input || t.empty}`}
          accessibilityLiveRegion="polite"
        >
          <Text variant="title">{input || ' '}</Text>
        </View>
        <Text
          variant="caption"
          color={wrong ? 'error' : 'textMuted'}
          align="center"
          accessibilityLiveRegion="polite"
        >
          {wrong ? `⚠️ ${t.wrong(triesLeft)}` : ' '}
        </Text>
      </View>

      <View style={styles.pad}>
        {KEYS.map((key) => (
          <Pressable
            key={key}
            onPress={() => press(key)}
            accessibilityRole="button"
            accessibilityLabel={key === 'back' ? t.delete : key === 'clear' ? t.clear : key}
            style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
          >
            <Text variant="title" color={key.length > 1 ? 'textMuted' : 'text'}>
              {key === 'back' ? '⌫' : key === 'clear' ? 'C' : key}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.actions}>
        <Button title={t.check} onPress={submit} disabled={!input} size="compact" />
        <Button title={t.cancel} onPress={leave} variant="ghost" size="compact" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
  },
  top: {
    gap: spacing.sm,
  },
  question: {
    marginTop: spacing.md,
  },
  answer: {
    alignSelf: 'center',
    minWidth: 140,
    minHeight: 64,
    marginTop: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerWrong: {
    borderColor: colors.error,
  },
  pad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  key: {
    width: '30%',
    minHeight: touch.child,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.primarySoft,
  },
  actions: {
    gap: spacing.sm,
  },
});
