import { useLocalSearchParams } from 'expo-router';
import { Placeholder, Screen, Text } from '../../../components';

// P2 Child report
export default function ChildReport() {
  const { id } = useLocalSearchParams();

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="caption" color="textMuted">
        Child {id}
      </Text>
      <Placeholder
        id="P2"
        title="Child report"
        phase="4.4"
        note={
          'Level, lessons, time this week, accuracy, per-world and per-skill breakdown, recent activity.'
        }
      />
    </Screen>
  );
}
