import { useRouter } from 'expo-router';
import { Button, Placeholder, Screen, Text } from '../../components';
import { useSessionStore } from '../../stores/sessionStore';
import strings from '../../strings';

// G11 Child settings
export default function ChildSettings() {
  const router = useRouter();
  const clearActiveChild = useSessionStore((s) => s.clearActiveChild);

  const switchPlayer = () => {
    clearActiveChild();
    router.dismissTo('/profiles');
  };

  return (
    <Screen scroll edges={['bottom']}>
      <Text variant="title">{strings.child.settings}</Text>
      <Placeholder
        id="G11"
        title="Child settings"
        phase="4.5"
        note={'Music and sound effect switches.'}
      />
      <Button
        title={strings.child.switchPlayer}
        icon="🔄"
        onPress={switchPlayer}
        variant="secondary"
      />
    </Screen>
  );
}
