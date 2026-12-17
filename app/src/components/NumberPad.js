import { Pressable, StyleSheet, View } from 'react-native';
import Text from './Text';
import strings from '../strings';
import { colors, radius, spacing, touch } from '../theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

/** Adds a pad key to a typed value: digits (up to maxLength), ⌫ and C. */
export function applyKey(value, key, maxLength) {
  if (key === 'back') return value.slice(0, -1);
  if (key === 'clear') return '';
  return value.length < maxLength ? value + key : value;
}

/**
 * Big phone-style number pad (64 dp keys) for small fingers: the parental gate and typing
 * activities with input "number". Calls onKey('0'…'9' | 'back' | 'clear').
 */
export default function NumberPad({ onKey, disabled = false, style }) {
  return (
    <View style={[styles.pad, style]}>
      {KEYS.map((key) => (
        <Pressable
          key={key}
          onPress={() => onKey(key)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={
            key === 'back' ? strings.keypad.delete : key === 'clear' ? strings.keypad.clear : key
          }
          accessibilityState={{ disabled }}
          style={({ pressed }) => [
            styles.key,
            pressed && styles.keyPressed,
            disabled && styles.keyDisabled,
          ]}
        >
          <Text variant="title" color={key.length > 1 ? 'textMuted' : 'text'}>
            {key === 'back' ? '⌫' : key === 'clear' ? 'C' : key}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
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
  keyDisabled: {
    opacity: 0.5,
  },
});
