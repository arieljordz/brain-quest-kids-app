import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../../../components';

// G5 Lesson results + G6 Rewards
export default function LessonResults() {
  const { lessonId } = useLocalSearchParams();
  const router = useRouter();
  const worldId = String(lessonId).split('.')[0];

  return (
    <Screen scroll>
      <Text variant="display" align="center">
        ⭐⭐⭐
      </Text>
      <Placeholder
        id="G5 + G6"
        title="Results and rewards"
        phase="2.3–2.4"
        note={
          "Stars and the guide's message, then the XP bar filling, coins counting up and a level-up celebration."
        }
      />
      <Button title="Back to the map" onPress={() => router.dismissTo(`/map/${worldId}`)} />
    </Screen>
  );
}
