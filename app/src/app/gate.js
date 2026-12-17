import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, NumberPad, Screen, Text } from '../components';
import { applyKey } from '../components/NumberPad';
import { MAX_TRIES, newChallenge, safeNext } from '../gate/challenge';
import { useGateStore } from '../stores/gateStore';
import strings from '../strings';
import { colors, radius, spacing } from '../theme';

const t = strings.gate;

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
    setInput((v) => applyKey(v, key, 3));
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

      <NumberPad onKey={press} />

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
  actions: {
    gap: spacing.sm,
  },
});
