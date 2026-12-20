import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components';
import strings from '../strings';
import { colors, radius, spacing, touch } from '../theme';

/**
 * The path tabs at the top of a world map with more than one path (Phase 6.3a), e.g.
 * "Grades 1–2", "Grades 3–4" and "Grades 5–6". Every path is open, so a tab only switches what the map shows.
 *
 * - `paths`: `[{ id, name }]` in map order.
 * - `color`: the world's ink, for the chosen tab and the outlines.
 */
export default function PathTabs({ paths, selected, color, onSelect }) {
  if (paths.length < 2) return null;
  // Three or more tabs (Phase 6.5a) get a smaller label, so "Grades 1–2" stays on one line on a phone.
  const many = paths.length > 2;
  return (
    <View style={styles.row} accessibilityRole="tablist" accessibilityLabel={strings.map.pathTabs}>
      {paths.map((p) => {
        const on = p.id === selected;
        return (
          <Pressable
            key={p.id}
            onPress={() => onSelect(p.id)}
            accessibilityRole="tab"
            accessibilityLabel={p.name}
            aria-selected={on}
            style={({ pressed }) => [
              styles.tab,
              many && styles.tabMany,
              { borderColor: color },
              on && { backgroundColor: color },
              pressed && !on && styles.pressed,
            ]}
          >
            <Text
              variant={many ? 'caption' : 'bodyStrong'}
              color={on ? 'textOnPrimary' : color}
              align="center"
              numberOfLines={1}
              style={many && styles.labelMany}
            >
              {p.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  tab: {
    flex: 1,
    minHeight: touch.min,
    borderWidth: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  tabMany: {
    paddingHorizontal: spacing.xs,
  },
  labelMany: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
});
