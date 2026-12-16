import { StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, radius, spacing } from '../theme';

/** A form-level error banner (e.g. "Can't reach the server"). Renders nothing without a message. */
export default function FormError({ message }) {
  if (!message) return null;
  return (
    <View style={styles.box} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <Text variant="body" style={styles.text}>
        ⚠️ {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#FDECEC',
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  text: {
    color: '#9B1C20',
  },
});
