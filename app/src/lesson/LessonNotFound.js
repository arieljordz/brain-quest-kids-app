import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '../components';
import strings from '../strings';

/** A lesson ID with no content behind it (an old link, a content bug). */
export default function LessonNotFound() {
  const router = useRouter();
  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <Card style={{ alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 44, lineHeight: 54 }}>🧭</Text>
        <Text variant="heading" align="center">
          {strings.lesson.notFoundTitle}
        </Text>
        <Text align="center" color="textMuted">
          {strings.lesson.notFoundBody}
        </Text>
        <Button title={strings.child.back} onPress={() => router.replace('/worlds')} />
      </Card>
    </Screen>
  );
}
