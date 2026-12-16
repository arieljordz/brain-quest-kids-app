import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../../../components';
import strings from '../../../../strings';

// G3 Lesson intro
export default function LessonIntro() {
  const { lessonId } = useLocalSearchParams();
  const router = useRouter();

  return (
    <Screen scroll>
      <Text variant="caption" color="textMuted">
        {lessonId}
      </Text>
      <Placeholder
        id="G3"
        title="Lesson intro"
        phase="2.3"
        note={"The world's guide says the lesson goal (read aloud), then the child taps Start."}
      />
      <Button
        title={strings.child.start}
        icon="▶️"
        onPress={() => router.replace(`/lesson/${lessonId}/play`)}
      />
      <Button
        title={strings.child.back}
        variant="ghost"
        size="compact"
        onPress={() => router.back()}
      />
    </Screen>
  );
}
