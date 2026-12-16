import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../../../components';

// G4 Activity player
export default function LessonPlay() {
  const { lessonId } = useLocalSearchParams();
  const router = useRouter();

  return (
    <Screen scroll>
      <Text variant="caption" color="textMuted">
        {lessonId} · activity 1 of 8
      </Text>
      <Placeholder
        id="G4"
        title="Activity player"
        phase="2.1–2.3"
        note={
          'One activity at a time with a progress bar, read-aloud button, Pip\'s hints and an exit button that asks "Are you sure?".'
        }
      />
      <Button
        title="Finish lesson (placeholder)"
        onPress={() => router.replace(`/lesson/${lessonId}/results`)}
      />
    </Screen>
  );
}
