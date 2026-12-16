import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';
import { colors, spacing, worldColors } from '../../theme';

// Temporary world list. Phase 2.1 reads worlds from the content packs instead.
const WORLDS = [
  { id: 'numeria', name: 'Numeria', subject: 'Math', emoji: '🔢', guide: 'Professor Hoot 🦉' },
  { id: 'letterwood', name: 'Letterwood', subject: 'English', emoji: '📚', guide: 'Scribble 🦊' },
];

// G1 World select
export default function Worlds() {
  const router = useRouter();

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.worlds}</Text>

      {WORLDS.map((w) => (
        <Card
          key={w.id}
          onPress={() => router.push(`/map/${w.id}`)}
          style={[styles.world, { backgroundColor: worldColors[w.id].primary }]}
          accessibilityLabel={`Go to ${w.name}, the ${w.subject} world`}
        >
          <Text style={styles.worldEmoji}>{w.emoji}</Text>
          <View style={styles.worldText}>
            <Text variant="title" color={colors.textOnPrimary}>
              {w.name}
            </Text>
            <Text variant="bodyStrong" color={colors.textOnPrimary}>
              {w.subject} · {w.guide}
            </Text>
            <Text variant="caption" color={colors.textOnPrimary}>
              ⭐ 0 / 30 · 0 of 10 crystals lit
            </Text>
          </View>
        </Card>
      ))}

      <Placeholder
        id="G1"
        title="World select"
        phase="3.1"
        note={"World cards will show the child's real stars and lit crystals."}
      />

      <View style={styles.row}>
        <Button
          title={strings.child.shop}
          icon="🛍️"
          href="/shop"
          variant="accent"
          style={styles.flex}
        />
        <Button
          title={strings.child.trophies}
          icon="🏆"
          href="/trophies"
          variant="secondary"
          style={styles.flex}
        />
      </View>
      <Button
        title={strings.child.settings}
        icon="⚙️"
        href="/settings"
        variant="ghost"
        size="compact"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  world: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderWidth: 0,
    minHeight: 120,
  },
  worldEmoji: {
    fontSize: 56,
    lineHeight: 64,
  },
  worldText: {
    flex: 1,
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
});
