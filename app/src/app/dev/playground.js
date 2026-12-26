import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Stack, useRouter } from 'expo-router';
import { Button, Screen, Text, TextField } from '../../components';
import { getActivity, lessonIdOf, listActivities } from '../../content';
import { spacing } from '../../theme';

// Every screen, for quick testing. Grouped like the SRS screen list.
const SCREENS = [
  [
    'Game',
    [
      ['G1 World select', '/worlds'],
      ['G2 Map: Numeria', '/map/numeria'],
      ['G2 Map: Letterwood', '/map/letterwood'],
      ['G2 Map: Sproutspire', '/map/sproutspire'],
      ['G2 Map: Atlas Isles', '/map/atlas-isles'],
      ['G2 Map: Hearthvale', '/map/hearthvale'],
      ['G3 Lesson intro', '/lesson/numeria.l01'],
      ['G4 Activity player', '/lesson/numeria.l01/play'],
      ['G5 Results', '/lesson/numeria.l01/results'],
      ['G6 Rewards', '/lesson/numeria.l01/rewards'],
      ['G7 Quests', '/quests'],
      ['G10 Trophies', '/trophies'],
      ['G11 Settings', '/settings'],
    ],
  ],
];

// D1 Activity playground (development builds only).
export default function Playground() {
  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: 'Dev tools' }} />
      <ActivityPicker />
      <Button title="🗺️ Map test: 24 crystals" href="/dev/map" variant="secondary" size="compact" />
      <Button title="📜 Quest test" href="/dev/quests" variant="secondary" size="compact" />
      <Button title="🧊 3D test" href="/dev/scene-3d" variant="secondary" size="compact" />
      <Button title="⛰️ Map trial" href="/dev/map-3d" variant="secondary" size="compact" />

      <Text variant="heading">All screens</Text>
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

const TYPE_ICONS = {
  multiple_choice: '🔘',
  drag_drop: '✋',
  matching: '🔗',
  typing: '⌨️',
};

// D1 Activity playground: every activity in the bundled packs, or one by ID.
function ActivityPicker() {
  const router = useRouter();
  const [id, setId] = useState('');
  const [error, setError] = useState(null);
  const activities = listActivities();
  const lessons = [...new Set(activities.map((a) => lessonIdOf(a.id)))];

  const play = (activityId) =>
    router.push({ pathname: '/dev/activity/[id]', params: { id: activityId } });
  const playTyped = () => {
    const trimmed = id.trim();
    if (!getActivity(trimmed)) {
      setError('No activity with that ID.');
      return;
    }
    setError(null);
    play(trimmed);
  };

  return (
    <View style={styles.group}>
      <Text variant="heading">Activity playground</Text>
      <TextField
        label="Play by ID"
        placeholder="numeria.l01.a01"
        autoCapitalize="none"
        autoCorrect={false}
        value={id}
        onChangeText={setId}
        onSubmitEditing={playTyped}
        error={error}
      />
      <Button title="Play" size="compact" onPress={playTyped} />
      {lessons.map((lessonId) => (
        <View key={lessonId} style={styles.group}>
          <Text variant="caption" color="textMuted">
            {lessonId}
          </Text>
          {activities
            .filter((a) => lessonIdOf(a.id) === lessonId)
            .map((a) => (
              <Button
                key={a.id}
                title={`${a.id.split('.').pop()} ${a.prompt.text}`}
                icon={TYPE_ICONS[a.type] ?? '❓'}
                variant="secondary"
                size="compact"
                onPress={() => play(a.id)}
              />
            ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
});
