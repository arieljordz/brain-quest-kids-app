import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import * as Speech from 'expo-speech';
import { Text } from '../components';
import strings from '../strings';
import { colors, radius, touch } from '../theme';

// Device text-to-speech (GDD decision: no recorded audio in the MVP). A little slower for kids.
const VOICE = { language: 'en-US', rate: 0.9 };

export function stopSpeaking() {
  Speech.stop();
}

/** Reads the parts one after another, stopping anything already being read. */
export function speak(parts, { onDone } = {}) {
  Speech.stop();
  const list = parts.filter(Boolean);
  list.forEach((text, i) => {
    const last = i === list.length - 1;
    Speech.speak(text, {
      ...VOICE,
      onDone: last ? onDone : undefined,
      onStopped: last ? onDone : undefined,
      onError: last ? onDone : undefined,
    });
  });
  if (!list.length) onDone?.();
}

/** Round 🔊 button. Tapping again while reading stops it. */
export default function ReadAloud({
  parts,
  size = touch.child,
  label = strings.activity.readAloud,
}) {
  const [speaking, setSpeaking] = useState(false);

  // Stop reading when the button goes away (next activity, leaving the screen).
  useEffect(() => () => Speech.stop(), []);

  const onPress = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(parts, { onDone: () => setSpeaking(false) });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: speaking }}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size },
        speaking && styles.speaking,
        pressed && styles.pressed,
      ]}
    >
      <Text style={{ fontSize: size * 0.45, lineHeight: size * 0.6 }}>
        {speaking ? '⏹️' : '🔊'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speaking: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
