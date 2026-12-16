import { StyleSheet, View } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../components';
import { useSessionStore } from '../../stores/sessionStore';
import { spacing } from '../../theme';

// Every screen, for quick testing. Grouped like the SRS screen list.
const SCREENS = [
  [
    'Auth',
    [
      ['A1 Welcome', '/welcome'],
      ['A2 Sign up', '/sign-up'],
      ['A3 Log in', '/log-in'],
    ],
  ],
  [
    'Profiles',
    [
      ["C1 Who's playing?", '/profiles'],
      ['C2 Add child', '/profiles/new'],
    ],
  ],
  [
    'Child',
    [
      ['G1 World select', '/worlds'],
      ['G2 Map: Numeria', '/map/numeria'],
      ['G2 Map: Letterwood', '/map/letterwood'],
      ['G3 Lesson intro', '/lesson/numeria.l01'],
      ['G4 Activity player', '/lesson/numeria.l01/play'],
      ['G5/G6 Results', '/lesson/numeria.l01/results'],
      ['G7 Quests', '/quests'],
      ['G8 Shop', '/shop'],
      ['G9 Wardrobe', '/wardrobe'],
      ['G10 Trophies', '/trophies'],
      ['G11 Settings', '/settings'],
    ],
  ],
  [
    'Parent',
    [
      ['P1 Parent home', '/parent'],
      ['P2 Child report', '/parent/child/sample-1'],
      ['P3 Account', '/parent/account'],
    ],
  ],
];

// D1 Activity playground (development builds only).
export default function Playground() {
  const activeChild = useSessionStore((s) => s.activeChild);
  const setActiveChild = useSessionStore((s) => s.setActiveChild);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: 'Dev tools' }} />
      <Placeholder
        id="D1"
        title="Activity playground"
        phase="2.1"
        note={'Play any activity or lesson by ID.'}
      />

      <Text variant="heading">All screens</Text>
      {!activeChild ? (
        <Button
          title="Pick sample child Mia first"
          size="compact"
          variant="accent"
          onPress={() =>
            setActiveChild({ id: 'sample-1', displayName: 'Mia', avatarId: 'avatar.fox' })
          }
        />
      ) : null}
      {SCREENS.map(([group, links]) => (
        <View key={group} style={styles.group}>
          <Text variant="caption" color="textMuted">
            {group}
          </Text>
          {links.map(([label, href]) => (
            <Button key={href} title={label} href={href} variant="secondary" size="compact" />
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
});
