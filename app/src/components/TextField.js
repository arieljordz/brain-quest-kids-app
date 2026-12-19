import { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Text, { MAX_TEXT_SCALE } from './Text';
import { colors, radius, spacing, touch, typography } from '../theme';

/**
 * Labelled text input with a hint or an error message underneath (the name in Settings).
 */
const TextField = forwardRef(function TextField(
  { label, error, hint, style, onFocus, onBlur, ...inputProps },
  ref,
) {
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
});
