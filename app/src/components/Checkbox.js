import { Pressable, StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, radius, spacing, touch } from '../theme';

/** Tappable checkbox with a label (and optional error). The whole row is the touch target. */
export default function Checkbox({ checked, onChange, label, error, style }) {
  return (
    <View style={[styles.wrap, style]}>
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        style={styles.row}
      >
        <View style={[styles.box, checked && styles.boxChecked, error && styles.boxError]}>
          {checked ? <Text style={styles.tick}>✓</Text> : null}
        </View>
        <Text variant="body" style={styles.label}>
          {label}
        </Text>
      </Pressable>
      {error ? (
        <Text variant="caption" color="error" accessibilityLiveRegion="polite">
          ⚠️ {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.min,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.sm / 2,
    borderWidth: 2,
    borderColor: colors.textMuted,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  boxError: {
    borderColor: colors.error,
  },
  tick: {
    color: colors.textOnPrimary,
    fontWeight: '800',
    fontSize: 18,
    lineHeight: 22,
  },
  label: {
    flex: 1,
  },
});
