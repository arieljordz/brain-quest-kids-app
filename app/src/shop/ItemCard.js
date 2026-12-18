import { Pressable, StyleSheet, View } from 'react-native';
import { playSound } from '../audio';
import { Text } from '../components';
import { colors, radius, shadow, spacing, touch } from '../theme';

/**
 * One item in the shop or wardrobe: its emoji, name and a short line under it (price, "Yours",
 * the level it unlocks at). `selected` gives it a thick ring; `dim` greys it out a little (locked).
 */
export default function ItemCard({ item, note, noteColor, selected, dim, onPress, label }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={() => {
        playSound('tap');
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.card,
        selected && styles.selected,
        dim && styles.dim,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.emoji}>{item.emoji ?? '🎁'}</Text>
      <Text variant="caption" align="center" numberOfLines={2}>
        {item.name}
      </Text>
      {note ? (
        <View style={styles.note}>
          <Text variant="caption" color={noteColor ?? 'text'} align="center">
            {note}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 104,
    minHeight: touch.child * 2,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  dim: {
    opacity: 0.6,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
  emoji: {
    fontSize: 40,
    lineHeight: 50,
  },
  note: {
    marginTop: 'auto',
  },
});
