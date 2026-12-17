import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import ActivityPlayer from '../../../activities/ActivityPlayer';
import { Button, Card, Screen, Text } from '../../../components';
import { getActivity, listActivities } from '../../../content';
import { spacing } from '../../../theme';

// D1 Activity playground: play one activity by ID (development builds only).
export default function PlayActivity() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [lastResult, setLastResult] = useState(null);

  if (!__DEV__) return <Redirect href="/" />;

  const all = listActivities();
  const index = all.findIndex((a) => a.id === id);
  const activity = getActivity(id);
  const go = (i) => router.setParams({ id: all[(i + all.length) % all.length].id });

  return (
    <Screen scroll edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: id ?? 'Activity' }} />

      <View style={styles.devBar}>
        <Text variant="caption" color="textMuted" style={styles.devInfo}>
          {activity
            ? `${index + 1} / ${all.length} · ${activity.type}${activity.mode ? ` (${activity.mode})` : ''}`
            : 'No activity with this ID'}
        </Text>
        <Button title="◀" size="compact" variant="secondary" onPress={() => go(index - 1)} />
        <Button title="▶" size="compact" variant="secondary" onPress={() => go(index + 1)} />
      </View>

      <ActivityPlayer
        key={id}
        activity={activity}
        onComplete={(result) => {
          setLastResult(result);
          go(index + 1);
        }}
      />

      {lastResult ? (
        <Card style={styles.result}>
          <Text variant="caption" color="textMuted">
            Last result (handed to the lesson flow in 2.3)
          </Text>
          <Text variant="caption" selectable>
            {JSON.stringify(lastResult)}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  devBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  devInfo: {
    flex: 1,
  },
  result: {
    gap: spacing.xs,
  },
});
