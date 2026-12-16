import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../components';
import strings from '../../strings';

// C2 Add / edit child. Route: /profiles/new to add, /profiles/<childId> to edit.
export default function EditChild() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const isNew = id === 'new';

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{isNew ? strings.profiles.newChild : strings.profiles.editChild}</Text>
      <Placeholder
        id="C2"
        title="Add / edit child"
        phase="1.4"
        note={'Display name, one of 8 avatars, and grade. Opens only after the parental gate.'}
      />
      <Button title="Save (placeholder)" onPress={() => router.back()} />
    </Screen>
  );
}
