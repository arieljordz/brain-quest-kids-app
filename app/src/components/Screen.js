import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';

/**
 * Page wrapper: safe area, background color and padding.
 * `scroll` makes the content scrollable; `edges` controls which safe-area edges are padded
 * (screens under a navigation header usually only need the bottom).
 */
export default function Screen({
  scroll = false,
  edges = ['top', 'bottom'],
  backgroundColor = colors.background,
  style,
  contentStyle,
  children,
}) {
  const inner = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor }, style]}>
      {inner}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
});
