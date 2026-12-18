import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Text, { MAX_TEXT_SCALE } from './Text';
import { colors, radius, spacing, touch, typography } from '../theme';

/**
 * Labelled text input with an error message underneath. For parent forms.
 * `secure` hides the text and adds a Show/Hide toggle.
 */
const TextField = forwardRef(function TextField(
  { label, error, secure = false, hint, style, onFocus, onBlur, ...inputProps },
  ref,
) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrap, style]}>
      <Text variant="bodyStrong" nativeID={`${label}-label`}>
        {label}
      </Text>
      <View style={[styles.box, focused && styles.boxFocused, error && styles.boxError]}>
        <TextInput
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure && hidden}
          accessibilityLabel={label}
          accessibilityLabelledBy={`${label}-label`}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={8}
            style={styles.toggle}
          >
            <Text variant="caption" color="primary">
              {hidden ? 'Show' : 'Hide'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" color="error" accessibilityLiveRegion="polite">
          ⚠️ {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" color="textMuted">
          {hint}
        </Text>
      ) : null}
    </View>
  );
});

export default TextField;

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch.min + 4,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  boxFocused: {
    borderColor: colors.primary,
  },
  boxError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  toggle: {
    paddingLeft: spacing.sm,
    minHeight: touch.min,
    justifyContent: 'center',
  },
});
