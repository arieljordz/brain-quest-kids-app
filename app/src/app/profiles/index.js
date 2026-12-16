import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Placeholder, Screen, Text } from '../../components';
import { useSessionStore } from '../../stores/sessionStore';
import strings from '../../strings';
import { colors, radius, spacing } from '../../theme';

// Sample profiles so the flow can be tried. Phase 1.4 loads real ones from GET /children.
const SAMPLE_CHILDREN = [
  { id: 'sample-1', displayName: 'Mia', avatarId: 'avatar.fox', emoji: '🦊' },
  { id: 'sample-2', displayName: 'Leo', avatarId: 'avatar.panda', emoji: '🐼' },
];

// C1 Who's playing?
export default function WhoIsPlaying() {
  const router = useRouter();
  const setActiveChild = useSessionStore((s) => s.setActiveChild);

  const pick = (child) => {
    setActiveChild(child);
    router.push('/worlds');
  };

  return (
    <Screen scroll>
      <Text variant="title" align="center">
        {strings.profiles.whoIsPlaying}
      </Text>

      <View style={styles.grid}>
        {SAMPLE_CHILDREN.map((child) => (
          <Card
            key={child.id}
            onPress={() => pick(child)}
            style={styles.profile}
            accessibilityLabel={`Play as ${child.displayName}`}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarEmoji}>{child.emoji}</Text>
            </View>
            <Text variant="heading">{child.displayName}</Text>
          </Card>
        ))}
      </View>

      <Placeholder
        id="C1"
        title="Who's playing?"
        phase="1.4"
        note={
          'These are sample profiles. Adding a child and opening the parent area will sit behind the parental gate.'
        }
      />

      <Button
        title={strings.profiles.addChild}
        icon="➕"
        href="/profiles/new"
        variant="secondary"
      />
      <Button
        title={strings.profiles.parents}
        icon="🔒"
        href="/parent"
        variant="ghost"
        size="compact"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  profile: {
    width: 140,
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 48,
    lineHeight: 56,
  },
});
