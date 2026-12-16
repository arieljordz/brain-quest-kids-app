import { StyleSheet, View } from 'react-native';
import Text from './Text';
import { colors, radius, spacing } from '../theme';

/**
 * Temporary box shown on screens that aren't built yet.
 * Tells testers which screen this is (SRS screen ID), which phase builds it, and what will be there.
 * Remove from a screen when its phase is done.
 *   <Placeholder id="G7" title="Quest log" phase="3.2" note="Active and completed quests." />
 */
export default function Placeholder({ id, title, phase, note }) {
  return (
    <View style={styles.box} accessibilityLabel={`Placeholder for ${title}`}>
      <Text variant="caption" color="primaryDark">
        {id} · built in Phase {phase}
      </Text>
      <Text variant="heading">{title}</Text>
      {note ? (
        <Text variant="body" color="textMuted">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.xs,
  },
});
